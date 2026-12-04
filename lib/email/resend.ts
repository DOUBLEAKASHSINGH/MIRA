import { formatPaiseToINR } from "@/lib/utils";
import { renderTaxInvoiceHtml } from "@/lib/invoicing";
import { prisma } from "@/lib/db/prisma";

interface EmailAttachment {
  filename: string;
  content: string; // base64
}

async function dispatchResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "MIRA <orders@mira.in>";

  if (!apiKey || apiKey.includes("yourResendApiKeyHere")) {
    console.info(
      `[MIRA Email Sandbox] To: ${params.to} | Subject: ${params.subject} | Attachments: ${
        params.attachments?.map((a) => a.filename).join(", ") || "none"
      }`
    );
    return;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.attachments?.length ? { attachments: params.attachments } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("[MIRA Resend Error]", res.status, errText);
    }
  } catch (err) {
    // Email failures must never block order confirmation or fulfilment
    console.error("[MIRA Resend Network Error]", err);
  }
}

export async function sendOrderConfirmationEmail(orderId: string): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { email: true, name: true } },
      items: true,
      taxInvoices: { include: { lines: true } },
    },
  });

  if (!order) return;
  const recipientEmail = order.user?.email || order.guestEmail;
  if (!recipientEmail) return;

  const addr = order.shippingAddressSnapshot as {
    recipientName?: string;
    line1?: string;
    city?: string;
    stateName?: string;
    postalCode?: string;
  };

  const attachments: EmailAttachment[] = [];
  const invoice = order.taxInvoices[0];
  if (invoice) {
    const taxSettings = await prisma.taxSettings.findFirst({ where: { isActive: true } });
    const regAddr = (taxSettings?.registeredAddress || {}) as {
      line1?: string;
      city?: string;
      postalCode?: string;
    };
    const invoiceHtml = renderTaxInvoiceHtml({
      invoice,
      orderNumber: order.orderNumber,
      sellerLegalName: taxSettings?.legalName || "MIRA Apparel Private Limited",
      sellerAddressLine: `${regAddr.line1 || "Okhla Phase III"}, ${regAddr.city || "New Delhi"} ${regAddr.postalCode || "110020"}`,
      shippingAddress: order.shippingAddressSnapshot as {
        recipientName?: string;
        line1?: string;
        city?: string;
        postalCode?: string;
        gstStateCode?: string;
      },
    });
    attachments.push({
      filename: `${invoice.invoiceNumber.replace(/\//g, "-")}.html`,
      content: Buffer.from(invoiceHtml, "utf-8").toString("base64"),
    });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const itemsRows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #ddd8ce;">${i.productNameSnapshot} (${i.colourSnapshot} / ${i.sizeSnapshot}) × ${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #ddd8ce;text-align:right;">${formatPaiseToINR(i.lineTotalPaise)}</td></tr>`
    )
    .join("");

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F5F0;padding:28px;color:#181816;">
    <h1 style="letter-spacing:0.25em;font-weight:500;margin:0 0 16px;">M I R A</h1>
    <p style="font-size:14px;">Thank you, ${addr.recipientName || order.user?.name || "Customer"}. Your order <strong>${order.orderNumber}</strong> is confirmed.</p>
    <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:13px;">
      ${itemsRows}
      <tr><td style="padding:12px 0;font-weight:bold;">Total Payable (${order.paymentMethod})</td><td style="padding:12px 0;text-align:right;font-weight:bold;">${formatPaiseToINR(order.grandTotalPaise)}</td></tr>
    </table>
    <p style="font-size:12px;color:#5C5852;"><strong>Delivering to:</strong> ${addr.line1 || ""}, ${addr.city || ""}, ${addr.stateName || ""} - ${addr.postalCode || ""}</p>
    <p style="margin-top:20px;"><a href="${appUrl}/track?order=${encodeURIComponent(order.orderNumber)}" style="background:#181816;color:#F7F5F0;padding:10px 18px;text-decoration:none;font-size:12px;text-transform:uppercase;letter-spacing:0.12em;">Track Your Order</a></p>
    <p style="font-size:11px;color:#8E887E;margin-top:24px;">Your GST Tax Invoice is attached to this email.</p>
  </div>`;

  await dispatchResendEmail({
    to: recipientEmail,
    subject: `MIRA Order Confirmed — ${order.orderNumber}`,
    html,
    attachments,
  });
}

export async function sendShipmentDispatchedEmail(params: {
  orderId: string;
  awbCode: string;
  courierName: string;
  trackingUrl?: string | null;
}): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: { user: { select: { email: true, name: true } } },
  });
  if (!order) return;
  const recipientEmail = order.user?.email || order.guestEmail;
  if (!recipientEmail) return;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const trackHref = `${appUrl}/track?order=${encodeURIComponent(order.orderNumber)}`;

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F5F0;padding:28px;color:#181816;">
    <h1 style="letter-spacing:0.25em;font-weight:500;margin:0 0 16px;">M I R A</h1>
    <p style="font-size:14px;">Your order <strong>${order.orderNumber}</strong> has been dispatched from our New Delhi facility.</p>
    <p style="font-size:13px;color:#5C5852;">Courier: <strong>${params.courierName}</strong><br/>AWB Tracking Number: <strong>${params.awbCode}</strong></p>
    <p style="margin-top:20px;"><a href="${trackHref}" style="background:#181816;color:#F7F5F0;padding:10px 18px;text-decoration:none;font-size:12px;text-transform:uppercase;letter-spacing:0.12em;">Track Parcel Live</a></p>
  </div>`;

  await dispatchResendEmail({
    to: recipientEmail,
    subject: `Dispatched: Order ${order.orderNumber} (${params.awbCode})`,
    html,
  });
}

export async function sendPasswordResetEmail(params: {
  email: string;
  resetToken: string;
}): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetUrl = `${appUrl}/auth/reset-password/${params.resetToken}`;
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F5F0;padding:28px;color:#181816;">
    <h1 style="letter-spacing:0.25em;font-weight:500;margin:0 0 16px;">M I R A</h1>
    <p style="font-size:14px;">Click below to reset your MIRA account password (expires in 15 minutes):</p>
    <p style="margin-top:20px;"><a href="${resetUrl}" style="background:#181816;color:#F7F5F0;padding:10px 18px;text-decoration:none;font-size:12px;text-transform:uppercase;letter-spacing:0.12em;">Reset Password</a></p>
  </div>`;

  await dispatchResendEmail({
    to: params.email,
    subject: "Reset Your MIRA Password",
    html,
  });
}

export async function sendRefundConfirmationEmail(params: {
  orderId: string;
  refundAmountPaise: bigint;
  creditNoteNumber?: string;
}): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: { user: { select: { email: true } } },
  });
  const email = order?.user?.email || order?.guestEmail;
  if (!email || !order) return;

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F5F0;padding:28px;color:#181816;">
    <h1 style="letter-spacing:0.25em;font-weight:500;margin:0 0 16px;">M I R A</h1>
    <p style="font-size:14px;">Your refund of <strong>${formatPaiseToINR(params.refundAmountPaise)}</strong> for Order <strong>${order.orderNumber}</strong> has been processed.</p>
    ${params.creditNoteNumber ? `<p style="font-size:12px;color:#5C5852;">GST Credit Note Issued: <strong>${params.creditNoteNumber}</strong></p>` : ""}
  </div>`;

  await dispatchResendEmail({
    to: email,
    subject: `Refund Processed — Order ${order.orderNumber}`,
    html,
  });
}
