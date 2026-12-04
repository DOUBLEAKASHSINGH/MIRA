import type { InvoiceDocType, Prisma } from "@prisma/client";
import Decimal from "decimal.js";
import { formatPaiseToINR } from "@/lib/utils";

/**
 * Returns Indian Financial Year string e.g. "2026-27" (April 1 to March 31).
 */
export function getIndianFinancialYear(date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1-12
  if (month >= 4) {
    return `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
  }
  return `${year - 1}-${String(year % 100).padStart(2, "0")}`;
}

/**
 * Allocates the next sequential invoice or credit-note number safely inside a Prisma transaction.
 */
export async function allocateNextDocumentNumber(
  tx: Prisma.TransactionClient,
  docType: InvoiceDocType,
  prefix: string,
  date = new Date()
): Promise<{ documentNumber: string; financialYear: string }> {
  const financialYear = getIndianFinancialYear(date);

  const sequence = await tx.invoiceSequence.upsert({
    where: {
      financialYear_docType: { financialYear, docType },
    },
    update: {
      lastNumber: { increment: 1 },
    },
    create: {
      financialYear,
      docType,
      lastNumber: 1,
    },
  });

  const padded = String(sequence.lastNumber).padStart(5, "0");
  return {
    documentNumber: `${prefix}/${financialYear}/${padded}`,
    financialYear,
  };
}

/**
 * Issues an immutable TaxInvoice from an Order and its OrderTaxSnapshot inside a transaction.
 */
export async function issueTaxInvoiceForOrder(
  tx: Prisma.TransactionClient,
  orderId: string
) {
  const existing = await tx.taxInvoice.findFirst({
    where: { orderId },
    include: { lines: true },
  });
  if (existing) return existing;

  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    include: {
      items: true,
      taxSnapshot: { include: { lines: true } },
    },
  });

  if (!order.taxSnapshot) {
    throw new Error(`Order ${order.orderNumber} is missing OrderTaxSnapshot`);
  }

  const settings = await tx.taxSettings.findFirst({
    where: { isActive: true },
  });
  const prefix = settings?.invoicePrefix || "MIRA-INV";

  const { documentNumber, financialYear } = await allocateNextDocumentNumber(
    tx,
    "INVOICE",
    prefix
  );

  const taxLineMap = new Map(
    order.taxSnapshot.lines.map((tl) => [tl.orderItemId, tl])
  );

  return tx.taxInvoice.create({
    data: {
      invoiceNumber: documentNumber,
      financialYear,
      orderId: order.id,
      sellerGstin: order.taxSnapshot.sellerGstin,
      buyerStateCode: order.taxSnapshot.placeOfSupplyStateCode,
      taxRegime: order.taxSnapshot.taxRegime,
      taxableValuePaise: order.taxSnapshot.taxableValuePaise,
      cgstPaise: order.taxSnapshot.cgstPaise,
      sgstPaise: order.taxSnapshot.sgstPaise,
      igstPaise: order.taxSnapshot.igstPaise,
      grandTotalPaise: order.grandTotalPaise,
      lines: {
        create: order.items.map((item) => {
          const tl = taxLineMap.get(item.id);
          return {
            orderItemId: item.id,
            description: `${item.productNameSnapshot} (${item.colourSnapshot} / ${item.sizeSnapshot})`,
            hsnCode: item.hsnCodeSnapshot,
            quantity: item.quantity,
            taxableValuePaise: tl?.taxableValuePaise ?? item.lineTotalPaise,
            taxRateBps: tl?.taxRateBps ?? 1200,
            cgstPaise: tl?.cgstPaise ?? 0n,
            sgstPaise: tl?.sgstPaise ?? 0n,
            igstPaise: tl?.igstPaise ?? 0n,
            lineTotalPaise: item.lineTotalPaise,
          };
        }),
      },
    },
    include: { lines: true },
  });
}

/**
 * Generates a clean printable HTML GST Tax Invoice (suitable for browser Save-as-PDF / print).
 */
export function renderTaxInvoiceHtml(params: {
  invoice: {
    invoiceNumber: string;
    issuedAt: Date | string;
    sellerGstin: string;
    buyerStateCode: string;
    taxRegime: string;
    taxableValuePaise: bigint | number;
    cgstPaise: bigint | number;
    sgstPaise: bigint | number;
    igstPaise: bigint | number;
    grandTotalPaise: bigint | number;
    lines: Array<{
      description: string;
      hsnCode: string;
      quantity: number;
      taxableValuePaise: bigint | number;
      taxRateBps: number;
      cgstPaise: bigint | number;
      sgstPaise: bigint | number;
      igstPaise: bigint | number;
      lineTotalPaise: bigint | number;
    }>;
  };
  orderNumber: string;
  sellerLegalName: string;
  sellerAddressLine: string;
  shippingAddress: {
    recipientName?: string;
    line1?: string;
    city?: string;
    postalCode?: string;
    gstStateCode?: string;
  };
}): string {
  const { invoice } = params;
  const rows = invoice.lines
    .map(
      (l) => `
      <tr>
        <td>${l.description}</td>
        <td>${l.hsnCode}</td>
        <td class="num">${l.quantity}</td>
        <td class="num">${formatPaiseToINR(l.taxableValuePaise, true)}</td>
        <td class="num">${new Decimal(l.taxRateBps).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0)}%</td>
        <td class="num">${formatPaiseToINR(l.cgstPaise, true)}</td>
        <td class="num">${formatPaiseToINR(l.sgstPaise, true)}</td>
        <td class="num">${formatPaiseToINR(l.igstPaise, true)}</td>
        <td class="num">${formatPaiseToINR(l.lineTotalPaise, true)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice ${invoice.invoiceNumber}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #181816; margin: 32px; font-size: 12px; }
    .header { display: flex; justify-content: space-between; border-bottom: 1px solid #181816; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 24px; letter-spacing: 0.2em; font-weight: 600; }
    .meta { text-align: right; line-height: 1.5; }
    .grid { display: flex; justify-content: space-between; margin-bottom: 20px; gap: 24px; }
    .box { flex: 1; border: 1px solid #ddd8ce; padding: 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th, td { border: 1px solid #ddd8ce; padding: 8px; text-align: left; }
    th { background: #f7f5f0; font-size: 11px; text-transform: uppercase; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .totals { width: 320px; margin-left: auto; border-collapse: collapse; }
    .footer { margin-top: 32px; font-size: 10px; color: #5c5852; border-top: 1px solid #ddd8ce; padding-top: 10px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">M I R A</div>
      <div>${params.sellerLegalName}</div>
      <div>GSTIN: ${invoice.sellerGstin}</div>
      <div>${params.sellerAddressLine}</div>
    </div>
    <div class="meta">
      <strong>TAX INVOICE</strong><br/>
      Invoice No: <strong>${invoice.invoiceNumber}</strong><br/>
      Order No: ${params.orderNumber}<br/>
      Issued: ${new Date(invoice.issuedAt).toLocaleDateString("en-IN")}<br/>
      Supply Regime: ${invoice.taxRegime}
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <strong>Billed &amp; Shipped To</strong><br/>
      ${params.shippingAddress.recipientName || "Customer"}<br/>
      ${params.shippingAddress.line1 || ""}<br/>
      ${params.shippingAddress.city || ""} - ${params.shippingAddress.postalCode || ""}<br/>
      Place of Supply (GST State Code): ${invoice.buyerStateCode}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item</th><th>HSN</th><th class="num">Qty</th><th class="num">Taxable</th>
        <th class="num">GST %</th><th class="num">CGST</th><th class="num">SGST</th>
        <th class="num">IGST</th><th class="num">Total</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <table class="totals">
    <tr><td>Taxable Value</td><td class="num">${formatPaiseToINR(invoice.taxableValuePaise, true)}</td></tr>
    <tr><td>CGST</td><td class="num">${formatPaiseToINR(invoice.cgstPaise, true)}</td></tr>
    <tr><td>SGST</td><td class="num">${formatPaiseToINR(invoice.sgstPaise, true)}</td></tr>
    <tr><td>IGST</td><td class="num">${formatPaiseToINR(invoice.igstPaise, true)}</td></tr>
    <tr><th>Grand Total (INR)</th><th class="num">${formatPaiseToINR(invoice.grandTotalPaise, true)}</th></tr>
  </table>
  <div class="footer">
    Provisional GST tax invoice generated by MIRA D2C Platform. Subject to final Chartered Accountant compliance verification.
  </div>
</body>
</html>`;
}
