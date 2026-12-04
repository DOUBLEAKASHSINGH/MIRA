import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export class InsufficientStockError extends Error {
  constructor(
    public readonly skuCode: string,
    public readonly available: number,
    public readonly requested: number
  ) {
    super(`Insufficient stock for ${skuCode}: available ${available}, requested ${requested}`);
    this.name = "InsufficientStockError";
  }
}

/**
 * Returns default active MIRA inventory location ID.
 */
export async function getDefaultLocationId(tx: Prisma.TransactionClient | typeof prisma = prisma): Promise<string> {
  const loc = await tx.inventoryLocation.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
  });
  if (!loc) {
    throw new Error("No active MIRA InventoryLocation configured.");
  }
  return loc.id;
}

/**
 * Computes sellable available stock across active locations for a SKU.
 * Formula: Available = OnHand - Reserved - Held
 */
export async function getVariantAvailableStock(variantId: string): Promise<number> {
  const rows = await prisma.finishedGoodsInventory.findMany({
    where: { productVariantId: variantId, inventoryLocation: { isActive: true } },
    select: { onHandQty: true, reservedQty: true, heldQty: true },
  });
  return rows.reduce(
    (sum, r) => sum + Math.max(0, r.onHandQty - r.reservedQty - r.heldQty),
    0
  );
}

/**
 * Atomically reserves SKU stock inside a Prisma transaction using conditional SQL UPDATE.
 * Prevents overselling under concurrent checkouts.
 */
export async function reserveVariantStockAtomic(
  tx: Prisma.TransactionClient,
  params: {
    productVariantId: string;
    skuCode: string;
    quantity: number;
    referenceId: string;
    locationId?: string;
  }
): Promise<void> {
  if (params.quantity <= 0) {
    throw new Error("Reservation quantity must be positive");
  }

  const locationId = params.locationId || (await getDefaultLocationId(tx));

  const updatedCount = await tx.$executeRaw`
    UPDATE finished_goods_inventories
    SET reserved_qty = reserved_qty + ${params.quantity},
        updated_at = NOW()
    WHERE product_variant_id = ${params.productVariantId}
      AND inventory_location_id = ${locationId}
      AND (on_hand_qty - reserved_qty - held_qty) >= ${params.quantity}
  `;

  if (Number(updatedCount) === 0) {
    const inv = await tx.finishedGoodsInventory.findUnique({
      where: {
        productVariantId_inventoryLocationId: {
          productVariantId: params.productVariantId,
          inventoryLocationId: locationId,
        },
      },
    });
    const available = inv
      ? Math.max(0, inv.onHandQty - inv.reservedQty - inv.heldQty)
      : 0;
    throw new InsufficientStockError(params.skuCode, available, params.quantity);
  }

  await tx.finishedGoodsMovement.create({
    data: {
      productVariantId: params.productVariantId,
      inventoryLocationId: locationId,
      deltaQty: -params.quantity,
      movementType: "ORDER_RESERVE",
      referenceId: params.referenceId,
      note: `Reserved ${params.quantity} unit(s) for order ${params.referenceId}`,
    },
  });
}

/**
 * Releases reserved stock (e.g. order cancellation or payment failure).
 */
export async function releaseReservedStockAtomic(
  tx: Prisma.TransactionClient,
  params: {
    productVariantId: string;
    quantity: number;
    referenceId: string;
    locationId?: string;
  }
): Promise<void> {
  const locationId = params.locationId || (await getDefaultLocationId(tx));

  await tx.$executeRaw`
    UPDATE finished_goods_inventories
    SET reserved_qty = GREATEST(0, reserved_qty - ${params.quantity}),
        updated_at = NOW()
    WHERE product_variant_id = ${params.productVariantId}
      AND inventory_location_id = ${locationId}
  `;

  await tx.finishedGoodsMovement.create({
    data: {
      productVariantId: params.productVariantId,
      inventoryLocationId: locationId,
      deltaQty: params.quantity,
      movementType: "ORDER_RELEASE",
      referenceId: params.referenceId,
      note: `Released reservation for ${params.referenceId}`,
    },
  });
}

/**
 * Commits reserved stock on physical dispatch (decrements both onHandQty and reservedQty).
 */
export async function dispatchReservedStockAtomic(
  tx: Prisma.TransactionClient,
  params: {
    productVariantId: string;
    quantity: number;
    referenceId: string;
    locationId?: string;
  }
): Promise<void> {
  const locationId = params.locationId || (await getDefaultLocationId(tx));

  await tx.$executeRaw`
    UPDATE finished_goods_inventories
    SET on_hand_qty = GREATEST(0, on_hand_qty - ${params.quantity}),
        reserved_qty = GREATEST(0, reserved_qty - ${params.quantity}),
        updated_at = NOW()
    WHERE product_variant_id = ${params.productVariantId}
      AND inventory_location_id = ${locationId}
  `;

  await tx.finishedGoodsMovement.create({
    data: {
      productVariantId: params.productVariantId,
      inventoryLocationId: locationId,
      deltaQty: -params.quantity,
      movementType: "DISPATCH",
      referenceId: params.referenceId,
      note: `Dispatched ${params.quantity} unit(s) for shipment ${params.referenceId}`,
    },
  });
}

/**
 * Posts QC-accepted production output into sellable finished-goods inventory.
 * Non-negotiable QC gate: only acceptedQty > 0 enters onHandQty.
 */
export async function postQcAcceptedStock(
  tx: Prisma.TransactionClient,
  params: {
    productionBatchId: string;
    productVariantId: string;
    acceptedQty: number;
    locationId?: string;
  }
): Promise<void> {
  if (params.acceptedQty <= 0) return;

  const locationId = params.locationId || (await getDefaultLocationId(tx));

  await tx.finishedGoodsInventory.upsert({
    where: {
      productVariantId_inventoryLocationId: {
        productVariantId: params.productVariantId,
        inventoryLocationId: locationId,
      },
    },
    update: {
      onHandQty: { increment: params.acceptedQty },
    },
    create: {
      productVariantId: params.productVariantId,
      inventoryLocationId: locationId,
      onHandQty: params.acceptedQty,
      reservedQty: 0,
      heldQty: 0,
    },
  });

  await tx.finishedGoodsMovement.create({
    data: {
      productVariantId: params.productVariantId,
      inventoryLocationId: locationId,
      productionBatchId: params.productionBatchId,
      deltaQty: params.acceptedQty,
      movementType: "PRODUCTION_RECEIPT",
      referenceId: params.productionBatchId,
      note: `QC accepted ${params.acceptedQty} unit(s) from batch`,
    },
  });
}
