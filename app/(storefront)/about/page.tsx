import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-10 py-16 space-y-10">
      <div className="border-b border-mira-border pb-6">
        <span className="text-[11px] uppercase tracking-[0.18em] text-mira-bronze">
          The Atelier · Okhla Phase III, New Delhi
        </span>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">
          Designed, Cut, Stitched &amp; Inspected Under One Roof
        </h1>
      </div>

      <div className="space-y-5 text-sm text-mira-ink-secondary leading-relaxed">
        <p>
          MIRA is a manufacturer-owned contemporary Indian apparel house. Unlike marketplaces or dropshipping labels, every garment begins in our own New Delhi pattern room and is cut, stitched, finished, and inspected by our own team.
        </p>
        <p>
          By removing middlemen markups, we bridge two worlds rarely found together: quiet architectural tailoring and genuinely accessible pricing — from ₹790 combed cotton essentials to ₹5,490 capsule outerwear.
        </p>
        <p>
          Every production run is tracked batch-by-batch and passes a mandatory Quality Control &amp; Finished-Garment Measurement Inspection before entering sellable inventory.
        </p>
      </div>

      <div className="flex gap-4 pt-4">
        <Link href="/women"><Button>Explore Women</Button></Link>
        <Link href="/men"><Button variant="outline">Explore Men</Button></Link>
      </div>
    </div>
  );
}
