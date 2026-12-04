import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth/auth";
import { ADMIN_ROLES } from "@/lib/auth/rbac";
import { renderTaxInvoiceHtml } from "@/lib/invoicing";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const session = await auth();

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      taxInvoices: { include: { lines: true } },
    },
  });

  if (!order || order.taxInvoices.length === 0) {
    return new NextResponse("Tax invoice not found.", { status: 404 });
  }

  const isAdmin =
    session?.user?.role && ADMIN_ROLES.includes(session.user.role);
  if (!isAdmin && order.userId && session?.user?.id !== order.userId) {
    return new NextResponse("Unauthorized", { status: 403 });
  }

  const taxSettings = await prisma.taxSettings.findFirst({
    where: { isActive: true },
  });
  const addrObj = (taxSettings?.registeredAddress || {}) as {
    line1?: string;
    city?: string;
    postalCode?: string;
  };

  const html = renderTaxInvoiceHtml({
    invoice: order.taxInvoices[0],
    orderNumber: order.orderNumber,
    sellerLegalName: taxSettings?.legalName || "MIRA Apparel Private Limited",
    sellerAddressLine: `${addrObj.line1 || "Okhla Phase III"}, ${addrObj.city || "New Delhi"} ${addrObj.postalCode || "110020"}`,
    shippingAddress: order.shippingAddressSnapshot as {
      recipientName?: string;
      line1?: string;
      city?: string;
      postalCode?: string;
      gstStateCode?: string;
    },
  });

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
