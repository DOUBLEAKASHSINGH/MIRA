import Link from "next/link";
import { formatPaiseToINR } from "@/lib/utils";
import type { StorefrontProductCard } from "@/services/catalogue.service";

export function ProductCard({ product }: { product: StorefrontProductCard }) {
  const isSoldOut = product.totalAvailableStock <= 0;

  return (
    <article className="group flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[3/4] w-full overflow-hidden bg-mira-surface border border-mira-border"
      >
        {product.primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.primaryImage.url}
            alt={product.primaryImage.altText}
            className="h-full w-full object-cover transition-opacity duration-500 group-hover:opacity-95"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-mira-ink-muted">
            MIRA
          </div>
        )}

        {product.secondaryImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.secondaryImage.url}
            alt={product.secondaryImage.altText}
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            loading="lazy"
          />
        )}

        {isSoldOut && (
          <span className="absolute left-3 top-3 bg-mira-ink-primary/90 px-2.5 py-1 text-[10px] uppercase tracking-widest text-mira-canvas">
            Sold Out
          </span>
        )}
      </Link>

      <div className="mt-3 flex flex-col gap-1">
        <span className="text-[11px] uppercase tracking-[0.08em] text-mira-ink-muted">
          {product.fitLabel} FIT · {product.category.name}
        </span>

        <Link
          href={`/products/${product.slug}`}
          className="text-sm font-normal text-mira-ink-primary hover:underline line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="flex items-baseline gap-2 text-sm tabular-nums">
          <span className="font-medium text-mira-ink-primary">
            {formatPaiseToINR(product.minSellingPricePaise)}
          </span>
          {product.compareAtPricePaise &&
            product.compareAtPricePaise > product.minSellingPricePaise && (
              <span className="text-xs text-mira-ink-muted line-through">
                {formatPaiseToINR(product.compareAtPricePaise)}
              </span>
            )}
        </div>

        {/* 10px Circular Colour Swatches */}
        {product.availableColours.length > 0 && (
          <div className="mt-1 flex items-center gap-1.5">
            {product.availableColours.map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="inline-block h-2.5 w-2.5 rounded-full border border-mira-ink-muted/50"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
