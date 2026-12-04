import { prisma } from "@/lib/db/prisma";
import { applyBps, toSafePaiseNumber } from "@/lib/money";
import { formatPaiseToINR } from "@/lib/utils";

export const FREE_SHIPPING_THRESHOLD_PAISE = 199900; // ₹1,999
export const DEFAULT_STANDARD_SHIPPING_PAISE = 9900; // ₹99

export interface CartItemView {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  skuCode: string;
  colour: string;
  colourHex: string;
  sizeLabel: string;
  imageUrl: string | null;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  availableStock: number;
  weightGrams: number;
  hsnCode: string;
}

export interface CartSummaryView {
  cartId: string;
  items: CartItemView[];
  itemCount: number;
  subtotalPaise: number;
  couponCode: string | null;
  discountPaise: number;
  freeShippingThresholdPaise: number;
  remainingForFreeShippingPaise: number;
  qualifiesForFreeShipping: boolean;
  estimatedShippingPaise: number;
  estimatedTotalPaise: number;
}

export async function getOrCreateCart(params: {
  userId?: string | null;
  sessionToken?: string | null;
}) {
  if (!process.env.DATABASE_URL) {
    throw new Error("Database is not configured");
  }

  if (params.userId) {
    const existing = await prisma.cart.findFirst({
      where: { userId: params.userId },
      orderBy: { updatedAt: "desc" },
    });
    if (existing) return existing;
    return prisma.cart.create({ data: { userId: params.userId } });
  }

  if (params.sessionToken) {
    const existing = await prisma.cart.findUnique({
      where: { sessionToken: params.sessionToken },
    });
    if (existing) return existing;
    return prisma.cart.create({ data: { sessionToken: params.sessionToken } });
  }

  const newToken = `mira_guest_${crypto.randomUUID()}`;
  return prisma.cart.create({ data: { sessionToken: newToken } });
}

export async function mergeGuestCartToUser(
  sessionToken: string,
  userId: string
): Promise<void> {
  if (!sessionToken || !userId || !process.env.DATABASE_URL) return;

  const guestCart = await prisma.cart.findUnique({
    where: { sessionToken },
    include: { items: true },
  });
  if (!guestCart || guestCart.items.length === 0) return;

  const userCart = await getOrCreateCart({ userId });
  if (userCart.id === guestCart.id) return;

  await prisma.$transaction(async (tx) => {
    for (const item of guestCart.items) {
      await tx.cartItem.upsert({
        where: {
          cartId_productVariantId: {
            cartId: userCart.id,
            productVariantId: item.productVariantId,
          },
        },
        update: {
          quantity: { increment: item.quantity },
        },
        create: {
          cartId: userCart.id,
          productVariantId: item.productVariantId,
          quantity: item.quantity,
        },
      });
    }

    if (!userCart.couponCode && guestCart.couponCode) {
      await tx.cart.update({
        where: { id: userCart.id },
        data: { couponCode: guestCart.couponCode },
      });
    }

    await tx.cart.delete({ where: { id: guestCart.id } });
  });
}

export async function evaluateCouponDiscount(params: {
  code: string;
  subtotalPaise: bigint;
  userId?: string | null;
}): Promise<{ valid: boolean; discountPaise: bigint; reason?: string; couponId?: string }> {
  const code = params.code.trim().toUpperCase();
  const coupon = await prisma.coupon.findUnique({
    where: { code },
    include: {
      redemptions: true,
    },
  });

  if (!coupon || !coupon.isActive) {
    return { valid: false, discountPaise: 0n, reason: "Invalid or inactive promo code." };
  }

  const now = new Date();
  if (now < coupon.validFrom || now > coupon.validTo) {
    return { valid: false, discountPaise: 0n, reason: "This promo code has expired." };
  }

  if (params.subtotalPaise < coupon.minOrderPaise) {
    return {
      valid: false,
      discountPaise: 0n,
      reason: `Minimum order of ${formatPaiseToINR(coupon.minOrderPaise)} required for ${code}.`,
    };
  }

  if (coupon.usageLimit !== null && coupon.redemptions.length >= coupon.usageLimit) {
    return { valid: false, discountPaise: 0n, reason: "Promo code usage limit reached." };
  }

  if (params.userId) {
    const userCount = coupon.redemptions.filter((r) => r.userId === params.userId).length;
    if (userCount >= coupon.perUserLimit) {
      return {
        valid: false,
        discountPaise: 0n,
        reason: "You have already used this promo code.",
      };
    }
  }

  let discountPaise = 0n;
  if (coupon.discountType === "PERCENT" && coupon.percentBps) {
    discountPaise = applyBps(params.subtotalPaise, coupon.percentBps);
    if (coupon.maxDiscountPaise && discountPaise > coupon.maxDiscountPaise) {
      discountPaise = coupon.maxDiscountPaise;
    }
  } else {
    discountPaise = coupon.valuePaise;
  }

  if (discountPaise > params.subtotalPaise) {
    discountPaise = params.subtotalPaise;
  }

  return { valid: true, discountPaise, couponId: coupon.id };
}

export async function buildCartSummary(cartId: string): Promise<CartSummaryView> {
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          productVariant: {
            include: {
              size: { select: { label: true } },
              inventories: { select: { onHandQty: true, reservedQty: true, heldQty: true } },
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  hsnCode: true,
                  weightGrams: true,
                  status: true,
                  images: {
                    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                    take: 1,
                    select: { secureUrl: true, url: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!cart) {
    return {
      cartId,
      items: [],
      itemCount: 0,
      subtotalPaise: 0,
      couponCode: null,
      discountPaise: 0,
      freeShippingThresholdPaise: FREE_SHIPPING_THRESHOLD_PAISE,
      remainingForFreeShippingPaise: FREE_SHIPPING_THRESHOLD_PAISE,
      qualifiesForFreeShipping: false,
      estimatedShippingPaise: 0,
      estimatedTotalPaise: 0,
    };
  }

  const items: CartItemView[] = cart.items
    .filter((i) => i.productVariant.isActive && i.productVariant.product.status === "ACTIVE")
    .map((item) => {
      const v = item.productVariant;
      const availableStock = v.inventories.reduce(
        (sum, inv) => sum + Math.max(0, inv.onHandQty - inv.reservedQty - inv.heldQty),
        0
      );
      const unitPricePaise = toSafePaiseNumber(v.sellingPricePaise);
      return {
        id: item.id,
        variantId: v.id,
        productId: v.product.id,
        productName: v.product.name,
        productSlug: v.product.slug,
        skuCode: v.skuCode,
        colour: v.colour,
        colourHex: v.colourHex,
        sizeLabel: v.size.label,
        imageUrl: v.product.images[0]?.secureUrl || v.product.images[0]?.url || null,
        unitPricePaise,
        quantity: item.quantity,
        lineTotalPaise: unitPricePaise * item.quantity,
        availableStock,
        weightGrams: v.product.weightGrams,
        hsnCode: v.product.hsnCode,
      };
    });

  const subtotalPaise = items.reduce((sum, i) => sum + i.lineTotalPaise, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  let discountPaise = 0;
  let activeCoupon = cart.couponCode;
  if (cart.couponCode && subtotalPaise > 0) {
    const check = await evaluateCouponDiscount({
      code: cart.couponCode,
      subtotalPaise: BigInt(subtotalPaise),
      userId: cart.userId,
    });
    if (check.valid) {
      discountPaise = toSafePaiseNumber(check.discountPaise);
    } else {
      activeCoupon = null;
    }
  }

  const netSubtotal = Math.max(0, subtotalPaise - discountPaise);
  const qualifiesForFreeShipping = netSubtotal >= FREE_SHIPPING_THRESHOLD_PAISE;
  const remainingForFreeShippingPaise = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_PAISE - netSubtotal
  );
  const estimatedShippingPaise =
    items.length === 0 ? 0 : qualifiesForFreeShipping ? 0 : DEFAULT_STANDARD_SHIPPING_PAISE;

  return {
    cartId: cart.id,
    items,
    itemCount,
    subtotalPaise,
    couponCode: activeCoupon,
    discountPaise,
    freeShippingThresholdPaise: FREE_SHIPPING_THRESHOLD_PAISE,
    remainingForFreeShippingPaise,
    qualifiesForFreeShipping,
    estimatedShippingPaise,
    estimatedTotalPaise: netSubtotal + estimatedShippingPaise,
  };
}
