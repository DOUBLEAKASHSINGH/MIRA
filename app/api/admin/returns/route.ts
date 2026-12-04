import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";
import { getDefaultLocationId } from "@/services/inventory.service";
import { allocateNextDocumentNumber } from "@/lib/invoicing";
import { sendRefundConfirmationEmail } from "@/lib/email/resend";

const processReturnSchema = z.object({
  returnRequestId: z.string().min(1),
  action: z.enum(["APPROVE_AND_REFUND", "REJECT"]),
  condition: z.enum(["UNWORN", "DAMAGED", "STAINED"]).default("UNWORN"),
  restockDisposition: z.enum(["RESTOCK", "QUARANTINE", "SCRAP"]).default("RESTOCK"),
  adminNotes: z.string().optional(),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const returns = await prisma.returnRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      order: { select: { orderNumber: true, paymentMethod: true, grandTotalPaise: true } },
      items: { include: { orderItem: true } },
      refunds: true,
    },
  });

  return apiSuccess({ returns });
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
        data: { status: "REJECTED", adminNotes: parsed.data.adminNotes || "Rejected after review." },
      });
      return apiSuccess({ returnRequest: rejected });
    }

    const locationId = await getDefaultLocationId();
    const result = await prisma.$transaction(async (tx) => {
      let totalRefundPaise = 0n;
      let totalTaxableCredit = 0n;
      let totalCgstCredit = 0n;
      let totalSgstCredit = 0n;
      let totalIgstCredit = 0n;

      for (const item of rr.items) {
        await tx.returnItem.update({
          where: { id: item.id },
          data: {
            condition: parsed.data.condition,
            restockDisposition: parsed.data.restockDisposition,
          },
        });

        const unitNet = item.orderItem.lineTotalPaise / BigInt(item.orderItem.quantity);
        totalRefundPaise += unitNet * BigInt(item.quantity);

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
        }

        // Restock only if physical inspection approves RESTOCK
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

      const refund = await tx.refundTransaction.create({
        data: {
          orderId: rr.orderId,
          returnRequestId: rr.id,
          method: rr.order.paymentMethod === "RAZORPAY" ? "RAZORPAY_REFUND" : "BANK_TRANSFER",
          gatewayRefundId: `rfnd_mira_${Date.now()}`,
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

      await tx.orderCostLedger.updateMany({
        where: { orderId: rr.orderId },
        data: { refundedAmountPaise: { increment: totalRefundPaise } },
      });

      const updatedReturn = await tx.returnRequest.update({
        where: { id: rr.id },
        data: {
          status: "COMPLETED",
          adminNotes: parsed.data.adminNotes || "Inspected, refunded & GST Credit Note issued.",
        },
      });

      return { updatedReturn, refund, creditNoteNumber };
    });

    void sendRefundConfirmationEmail({
      orderId: rr.orderId,
      refundAmountPaise: result.refund.amountPaise,
      creditNoteNumber: result.creditNoteNumber,
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(
      "RETURN_PROCESS_FAILED",
      error instanceof Error ? error.message : "Could not process return",
      500
    );
  }
}
