import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";
import { getShippingProvider } from "@/lib/shipping";
import { dispatchReservedStockAtomic } from "@/services/inventory.service";
import { MIRA_PICKUP_POSTAL_CODE } from "@/services/checkout.service";
import { sendShipmentDispatchedEmail } from "@/lib/email/resend";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse || !user) return errorResponse!;

  try {
    const { id: orderId } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            productVariant: { include: { product: true } },
          },
        },
        fulfilmentGroups: {
          include: { shipments: true },
        },
      },
    });

    if (!order) return apiError("ORDER_NOT_FOUND", "Order not found.", 404);
    const fg = order.fulfilmentGroups[0];
    if (!fg) return apiError("NO_FULFILMENT_GROUP", "Fulfilment group missing.", 400);
    if (fg.shipments.length > 0) {
      return apiError("ALREADY_SHIPPED", "Shipment already generated for this parcel.", 409);
    }

    const delivery = order.shippingAddressSnapshot as {
      recipientName: string;
      phone: string;
      line1: string;
      line2?: string;
      city: string;
      stateSubdivisionCode: string;
      gstStateCode: string;
      postalCode: string;
    };

    const totalWeightGrams = order.items.reduce(
      (sum, oi) => sum + oi.productVariant.product.weightGrams * oi.quantity,
      0
    );

    const provider = getShippingProvider();
    const deliveryPostal = delivery.postalCode;
    const weightGrams = Math.max(250, totalWeightGrams);
    const rateQuotes = await provider
      .calculateRates({
        pickupPostalCode: MIRA_PICKUP_POSTAL_CODE,
        deliveryPostalCode: deliveryPostal,
        parcel: { weightGrams, lengthCm: 32, breadthCm: 24, heightCm: 5 },
        declaredValuePaise: order.grandTotalPaise,
        paymentMode: order.paymentMethod === "COD" ? "COD" : "PREPAID",
      })
      .catch(() => []);
    const actualShippingCostPaise = rateQuotes[0]?.totalRatePaise ?? 7900n;

    const shipResult = await provider.createShipment({
      fulfilmentGroupId: fg.id,
      orderNumber: order.orderNumber,
      pickupAddress: {
        name: "MIRA Atelier Dispatch",
        phone: "9810011223",
        line1: "Plot 42, Okhla Industrial Estate Phase III",
        city: "New Delhi",
        stateSubdivisionCode: "IN-DL",
        gstStateCode: "07",
        postalCode: MIRA_PICKUP_POSTAL_CODE,
        countryCode: "IN",
      },
      deliveryAddress: {
        name: delivery.recipientName,
        phone: delivery.phone,
        line1: delivery.line1,
        line2: delivery.line2,
        city: delivery.city,
        stateSubdivisionCode: delivery.stateSubdivisionCode || "IN-MH",
        gstStateCode: delivery.gstStateCode || "27",
        postalCode: deliveryPostal,
        countryCode: "IN",
      },
      parcel: {
        weightGrams,
        lengthCm: 32,
        breadthCm: 24,
        heightCm: 5,
      },
      items: order.items.map((oi) => ({
        skuCode: oi.skuSnapshot,
        name: oi.productNameSnapshot,
        quantity: oi.quantity,
        unitPricePaise: oi.unitPricePaise,
        hsnCode: oi.hsnCodeSnapshot,
      })),
      paymentMode: order.paymentMethod === "COD" ? "COD" : "PREPAID",
      collectableAmountPaise:
        order.paymentMethod === "COD" ? order.grandTotalPaise : 0n,
    });

    const label = await provider.generateLabel(shipResult.providerShipmentId);

    const shipment = await prisma.$transaction(async (tx) => {
      const createdShipment = await tx.shipment.create({
        data: {
          fulfilmentGroupId: fg.id,
          providerKey: provider.providerKey,
          providerShipmentId: shipResult.providerShipmentId,
          awbCode: shipResult.awbCode,
          courierName: shipResult.courierName,
          labelUrl: label.labelUrl,
          trackingUrl: `https://track.mira.in/awb/${encodeURIComponent(shipResult.awbCode)}`,
          status: shipResult.status,
          actualShippingCostPaise,
          events: {
            create: {
              status: shipResult.status,
              location: "MIRA New Delhi Facility",
              description: `AWB ${shipResult.awbCode} generated via ${shipResult.courierName}`,
            },
          },
        },
      });

      await tx.fulfilmentGroup.update({
        where: { id: fg.id },
        data: { status: "DISPATCHED", dispatchedAt: new Date() },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: "FULFILLED" },
      });

      await tx.orderCostLedger.updateMany({
        where: { orderId: order.id },
        data: { shippingCostActualPaise: actualShippingCostPaise, isEstimated: false },
      });

      for (const oi of order.items) {
        await dispatchReservedStockAtomic(tx, {
          productVariantId: oi.productVariantId,
          quantity: oi.quantity,
          referenceId: createdShipment.awbCode,
        });
      }

      await tx.adminAuditLog.create({
        data: {
          userId: user.id,
          action: "CREATE_SHIPMENT",
          entityType: "Order",
          entityId: order.id,
          detailsJson: { awbCode: createdShipment.awbCode, courier: createdShipment.courierName },
        },
      });

      return createdShipment;
    });

    void sendShipmentDispatchedEmail({
      orderId: order.id,
      awbCode: shipment.awbCode,
      courierName: shipment.courierName,
      trackingUrl: shipment.trackingUrl,
    });

    return apiSuccess({ shipment }, 201);
  } catch (error) {
    return apiError(
      "SHIPMENT_CREATE_FAILED",
      error instanceof Error ? error.message : "Could not create shipment",
      500
    );
  }
}
