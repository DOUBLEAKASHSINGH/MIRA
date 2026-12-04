import { notFound } from "next/navigation";

const POLICIES: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
  shipping: {
    title: "Shipping & GST Policy",
    sections: [
      {
        heading: "Complimentary Express Shipping",
        body: "Orders above ₹1,999 qualify for complimentary standard courier delivery across India. Orders below ₹1,999 carry a flat ₹99 shipping charge.",
      },
      {
        heading: "Dispatch from Our New Delhi Facility",
        body: "All orders are packed and dispatched directly from MIRA's Okhla Phase III facility within 24–48 business hours with live AWB tracking.",
      },
      {
        heading: "GST & Tax Invoices",
        body: "All listed prices are inclusive of applicable Indian GST. An itemized GST Tax Invoice (CGST+SGST for Delhi NCR, IGST for inter-state orders) is generated for every confirmed order.",
      },
    ],
  },
  returns: {
    title: "7-Day Returns & Size Exchanges",
    sections: [
      {
        heading: "Easy 7-Day Window",
        body: "Unused, unwashed garments with original MIRA tags intact are eligible for return or free size exchange within 7 days of delivery via your Account Order page.",
      },
      {
        heading: "Quality Inspection & Refunds",
        body: "Returned garments undergo physical inspection at our facility before restocking. Prepaid refunds are initiated via Razorpay to your original payment source within 3–5 business days, accompanied by a GST Credit Note.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      {
        heading: "Data Protection",
        body: "Customer contact, delivery address, and order details are used strictly for order fulfilment, GST invoicing, and courier tracking. Payment card/UPI details are processed securely via Razorpay.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    sections: [
      {
        heading: "Storefront & Pricing",
        body: "All prices are listed in Indian Rupees (INR). Stock availability is verified atomically at checkout.",
      },
    ],
  },
};

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-10 py-14 space-y-8">
      <h1 className="font-serif text-4xl border-b border-mira-border pb-4">
        {policy.title}
      </h1>
      <div className="space-y-6">
        {policy.sections.map((s) => (
          <div key={s.heading} className="space-y-2">
            <h2 className="text-xs uppercase tracking-widest font-semibold text-mira-ink-primary">
              {s.heading}
            </h2>
            <p className="text-sm text-mira-ink-secondary leading-relaxed">
              {s.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
