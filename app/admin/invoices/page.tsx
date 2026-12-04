import { prisma } from "@/lib/db/prisma";
import { formatPaiseToINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default async function AdminInvoicesPage() {
  const [invoices, creditNotes] = process.env.DATABASE_URL
    ? await Promise.all([
        prisma.taxInvoice.findMany({
          orderBy: { issuedAt: "desc" },
          include: { order: { select: { orderNumber: true } } },
        }),
        prisma.creditNote.findMany({
          orderBy: { issuedAt: "desc" },
          include: { taxInvoice: { select: { invoiceNumber: true } } },
        }),
      ])
    : [[], []];

  return (
    <div className="space-y-8">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">GST Tax Invoices &amp; Credit Notes</h1>
        <p className="text-xs text-mira-ink-secondary">
          Sequential financial-year GST documents. Provisional until Chartered Accountant sign-off.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-xs uppercase tracking-widest font-semibold">Tax Invoices</h2>
        <div className="border border-mira-border bg-white overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
              <tr>
                <th className="p-3">Invoice #</th>
                <th className="p-3">Order</th>
                <th className="p-3">Regime</th>
                <th className="p-3">Taxable</th>
                <th className="p-3">CGST</th>
                <th className="p-3">SGST</th>
                <th className="p-3">IGST</th>
                <th className="p-3">Total</th>
                <th className="p-3">Document</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="p-3 font-medium">{inv.invoiceNumber}</td>
                  <td className="p-3">{inv.order.orderNumber}</td>
                  <td className="p-3"><Badge variant="outline">{inv.taxRegime}</Badge></td>
                  <td className="p-3 tabular-nums">{formatPaiseToINR(inv.taxableValuePaise, true)}</td>
                  <td className="p-3 tabular-nums">{formatPaiseToINR(inv.cgstPaise, true)}</td>
                  <td className="p-3 tabular-nums">{formatPaiseToINR(inv.sgstPaise, true)}</td>
                  <td className="p-3 tabular-nums">{formatPaiseToINR(inv.igstPaise, true)}</td>
                  <td className="p-3 tabular-nums font-semibold">{formatPaiseToINR(inv.grandTotalPaise)}</td>
                  <td className="p-3">
                    <a
                      href={`/api/orders/${inv.order.orderNumber}/invoice`}
                      target="_blank"
                      rel="noreferrer"
                      className="underline text-mira-bronze"
                    >
                      Open / Print PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xs uppercase tracking-widest font-semibold">Credit Notes</h2>
        <div className="border border-mira-border bg-white overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
              <tr>
                <th className="p-3">Credit Note #</th>
                <th className="p-3">Against Invoice</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Credit Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {creditNotes.map((cn) => (
                <tr key={cn.id}>
                  <td className="p-3 font-medium">{cn.creditNoteNumber}</td>
                  <td className="p-3">{cn.taxInvoice.invoiceNumber}</td>
                  <td className="p-3">{cn.reason}</td>
                  <td className="p-3 tabular-nums font-semibold">{formatPaiseToINR(cn.totalCreditPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
