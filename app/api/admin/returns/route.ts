import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";
import {
  getDefaultLocationId,
  reserveVariantStockAtomic,
} from "@/services/inventory.service";
import { allocateNextDocumentNumber } from "@/lib/invoicing";
import { sendRefundConfirmationEmail } from "@/lib/email/resend";

const processReturnSchema = z.object({
  returnRequestId: z.string().min(1),
  action: z.enum(["APPROVE_AND_REFUND", "APPROVE_EXCHANGE", "REJECT"]),
  condition: z.enum(["UNWORN", "DAMAGED", "STAINED"]).default("UNWORN"),
  restockDisposition: z.enum(["RESTOCK", "QUARANTINE", "SCRAP"]).default("RESTOCK"),
  replacementVariantId: z.string().optional(),
  adminNotes: z.string().optional(),
});

async function issueRazorpayRefund(params: {
  gatewayPaymentId?: string | null;
  amountPaise: bigint;
}): Promise<string> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const isLiveKeys =
    Boolean(keyId && keySecret && params.gatewayPaymentId) &&
    !keyId!.includes("yourTestKeyId") &&
    !params.gatewayPaymentId!.startsWith("pay_test_");

  if (!isLiveKeys || !params.gatewayPaymentId) {
    return `rfnd_mira_test_${Date.now()}`;
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.gatewayPaymentId)}/refund`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({ amount: Number(params.amountPaise) }),
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay refund failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const [returns, variants] = await Promise.all([
    prisma.returnRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        order: { select: { orderNumber: true, paymentMethod: true, grandTotalPaise: true } },
        items: { include: { orderItem: true } },
        refunds: { include: { creditNotes: true } },
        exchangeCases: {
          include: {
            replacementOrder: { select: { orderNumber: true } },
            items: {
              include: {
                replacementVariant: {
                  include: { size: true, product: { select: { name: true } } },
                },
              },
            },
          },
        },
      },
    }),
    prisma.productVariant.findMany({
      where: { isActive: true },
      orderBy: { skuCode: "asc" },
      include: { product: { select: { name: true } }, size: { select: { label: true } } },
    }),
  ]);

  return apiSuccess({ returns, variants });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = processReturnSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_INPUT", "Invalid return processing request.", 400);
    }

    const rr = await prisma.returnRequest.findUnique({
      where: { id: parsed.data.returnRequestId },
      include: {
        items: { include: { orderItem: true } },
        order: {
          include: {
            payments: true,
            taxInvoices: true,
            taxSnapshot: { include: { lines: true } },
          },
        },
      },
    });

    if (!rr) return apiError("NOT_FOUND", "Return request not found.", 404);
    if (rr.status === "COMPLETED" || rr.status === "REJECTED") {
      return apiError("ALREADY_PROCESSED", "Return request already finalized.", 409);
    }

    if (parsed.data.action === "REJECT") {
      const rejected = await prisma.returnRequest.update({
        where: { id: rr.id },
        data: {
          status: "REJECTED",
          adminNotes: parsed.data.adminNotes || "Rejected after review.",
        },
      });
      return apiSuccess({ returnRequest: rejected });
    }

    const locationId = await getDefaultLocationId();
    const capturedPayment = rr.order.payments.find((p) => p.status === "CAPTURED");

    // Precompute totals so external Razorpay refund call happens before/cleanly with transaction
    let totalRefundPaise = 0n;
    let totalTaxableCredit = 0n;
    let totalCgstCredit = 0n;
    let totalSgstCredit = 0n;
    let totalIgstCredit = 0n;
    let restockedMfgCostPaise = 0n;

    for (const item of rr.items) {
      const unitNet = item.orderItem.lineTotalPaise / BigInt(item.orderItem.quantity);
      totalRefundPaise += unitNet * BigInt(item.quantity);

      if (parsed.data.restockDisposition === "RESTOCK") {
        restockedMfgCostPaise +=
          item.orderItem.unitManufacturingCostSnapshotPaise * BigInt(item.quantity);
      }

      const taxLine = rr.order.taxSnapshot?.lines.find(
        (l) => l.orderItemId === item.orderItemId
      );
      if (taxLine) {
        const ratioNumerator = BigInt(item.quantity);
        const ratioDenom = BigInt(item.orderItem.quantity);
        totalTaxableCredit += (taxLine.taxableValuePaise * ratioNumerator) / ratioDenom;
        totalCgstCredit += (taxLine.cgstPaise * ratioNumerator) / ratioDenom;
        totalSgstCredit += (taxLine.sgstPaise * ratioNumerator) / ratioDenom;
        totalIgstCredit += (taxLine.igstPaise * ratioNumerator) / ratioDenom;
      } else {
        totalTaxableCredit += unitNet * BigInt(item.quantity);
      }
    }

    let gatewayRefundId: string | null = null;
    if (parsed.data.action === "APPROVE_AND_REFUND" && rr.order.paymentMethod === "RAZORPAY") {
      gatewayRefundId = await issueRazorpayRefund({
        gatewayPaymentId: capturedPayment?.gatewayPaymentId,
        amountPaise: totalRefundPaise,
      });
    } else if (parsed.data.action === "APPROVE_AND_REFUND") {
      gatewayRefundId = `bank_rfnd_${Date.now()}`;
    }

    const result = await prisma.$transaction(async (tx) => {
      for (const item of rr.items) {
        await tx.returnItem.update({
          where: { id: item.id },
          data: {
            condition: parsed.data.condition,
            restockDisposition: parsed.data.restockDisposition,
          },
        });

        if (parsed.data.restockDisposition === "RESTOCK") {
          await tx.finishedGoodsInventory.upsert({
            where: {
              productVariantId_inventoryLocationId: {
                productVariantId: item.orderItem.productVariantId,
                inventoryLocationId: locationId,
              },
            },
            update: { onHandQty: { increment: item.quantity } },
            create: {
              productVariantId: item.orderItem.productVariantId,
              inventoryLocationId: locationId,
              onHandQty: item.quantity,
            },
          });

          await tx.finishedGoodsMovement.create({
            data: {
              productVariantId: item.orderItem.productVariantId,
              inventoryLocationId: locationId,
              deltaQty: item.quantity,
              movementType: "RETURN_RESTOCK",
              referenceId: rr.id,
              note: `Return ${rr.id} inspected (${parsed.data.condition}) & restocked`,
            },
          });
        }
      }

      if (parsed.data.action === "APPROVE_EXCHANGE") {
        if (!parsed.data.replacementVariantId) {
          throw new Error("Please select a replacement SKU variant for this exchange.");
        }
        const replacementVariant = await tx.productVariant.findUnique({
          where: { id: parsed.data.replacementVariantId },
          include: { product: true, size: true },
        });
        if (!replacementVariant) {
          throw new Error("Replacement SKU variant not found.");
        }

        const firstItem = rr.items[0];
        const exchangeOrderNumber = `${rr.order.orderNumber}-EX-${Date.now().toString().slice(-4)}`;

        await reserveVariantStockAtomic(tx, {
          productVariantId: replacementVariant.id,
          skuCode: replacementVariant.skuCode,
          quantity: firstItem.quantity,
          referenceId: exchangeOrderNumber,
          locationId,
        });

        const replacementOrder = await tx.order.create({
          data: {
            orderNumber: exchangeOrderNumber,
            userId: rr.order.userId,
            guestEmail: rr.order.guestEmail,
            status: "CONFIRMED",
            paymentMethod: rr.order.paymentMethod,
            subtotalPaise: 0n,
            discountPaise: 0n,
            shippingChargePaise: 0n,
            taxTotalPaise: 0n,
            grandTotalPaise: 0n,
            shippingAddressSnapshot: rr.order.shippingAddressSnapshot as object,
            billingAddressSnapshot: rr.order.billingAddressSnapshot as object,
            internalNotes: `Replacement exchange order for ${rr.order.orderNumber}`,
            items: {
              create: {
                productVariantId: replacementVariant.id,
                productNameSnapshot: replacementVariant.product.name,
                skuSnapshot: replacementVariant.skuCode,
                colourSnapshot: replacementVariant.colour,
                sizeSnapshot: replacementVariant.size.label,
                hsnCodeSnapshot: replacementVariant.product.hsnCode,
                quantity: firstItem.quantity,
                unitPricePaise: 0n,
                lineTotalPaise: 0n,
              },
            },
          },
          include: { items: true },
        });

        await tx.fulfilmentGroup.create({
          data: {
            orderId: replacementOrder.id,
            status: "PENDING",
            items: {
              create: replacementOrder.items.map((oi) => ({
                orderItemId: oi.id,
                quantity: oi.quantity,
              })),
            },
          },
        });

        const exchangeCase = await tx.exchangeCase.create({
          data: {
            returnRequestId: rr.id,
            replacementOrderId: replacementOrder.id,
            items: {
              create: {
                originalOrderItemId: firstItem.orderItemId,
                replacementVariantId: replacementVariant.id,
                quantity: firstItem.quantity,
                priceAdjustmentPaise: 0n,
              },
            },
          },
        });

        const updatedReturn = await tx.returnRequest.update({
          where: { id: rr.id },
          data: {
            status: "COMPLETED",
            adminNotes:
              parsed.data.adminNotes ||
              `Inspected (${parsed.data.condition}), replacement order ${exchangeOrderNumber} created.`,
          },
        });

        return { updatedReturn, exchangeCase, replacementOrder };
      }

      // Refund + Sequential GST Credit Note
      const refund = await tx.refundTransaction.create({
        data: {
          orderId: rr.orderId,
          returnRequestId: rr.id,
          method:
            rr.order.paymentMethod === "RAZORPAY"
              ? "RAZORPAY_REFUND"
              : "BANK_TRANSFER",
          gatewayRefundId,
          amountPaise: totalRefundPaise,
          status: "PROCESSED",
          processedAt: new Date(),
        },
      });

      let creditNoteNumber: string | undefined;
      const originalInvoice = rr.order.taxInvoices[0];
      if (originalInvoice) {
        const settings = await tx.taxSettings.findFirst({ where: { isActive: true } });
        const { documentNumber, financialYear } = await allocateNextDocumentNumber(
          tx,
          "CREDIT_NOTE",
          settings?.creditNotePrefix || "MIRA-CN"
        );
        creditNoteNumber = documentNumber;
        await tx.creditNote.create({
          data: {
            creditNoteNumber: documentNumber,
            financialYear,
            taxInvoiceId: originalInvoice.id,
            refundTransactionId: refund.id,
            reason: rr.reason,
            taxableValuePaise: totalTaxableCredit,
            cgstPaise: totalCgstCredit,
            sgstPaise: totalSgstCredit,
            igstPaise: totalIgstCredit,
            totalCreditPaise: totalRefundPaise,
          },
        });
      }

      // Update Admin Unit Economics Ledger with tax-exclusive refund & restocked COGS recovery
      const existingLedger = await tx.orderCostLedger.findUnique({
        where: { orderId: rr.orderId },
      });
      if (existingLedger) {
        const nextMfgCost =
          existingLedger.manufacturingCostSnapshotPaise > restockedMfgCostPaise
            ? existingLedger.manufacturingCostSnapshotPaise - restockedMfgCostPaise
            : 0n;
        await tx.orderCostLedger.update({
          where: { orderId: rr.orderId },
          data: {
            refundedAmountPaise: { increment: totalTaxableCredit },
            manufacturingCostSnapshotPaise: nextMfgCost,
            isEstimated: false,
          },
        });
      }

      const updatedReturn = await tx.returnRequest.update({
        where: { id: rr.id },
        data: {
          status: "COMPLETED",
          adminNotes:
            parsed.data.adminNotes ||
            `Inspected (${parsed.data.condition}), refunded & GST Credit Note ${creditNoteNumber || ""} issued.`,
        },
      });

      return { updatedReturn, refund, creditNoteNumber };
    });

    if ("refund" in result && result.refund) {
      void sendRefundConfirmationEmail({
        orderId: rr.orderId,
        refundAmountPaise: result.refund.amountPaise,
        creditNoteNumber: result.creditNoteNumber,
      });
    }

    return apiSuccess(result);
  } catch (error) {
    return apiError(
      "RETURN_PROCESS_FAILED",
      error instanceof Error ? error.message : "Could not process return",
      500
    );
  }
}
