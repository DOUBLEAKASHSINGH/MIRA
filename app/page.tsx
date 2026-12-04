import Link from "next/link";
import { CheckCircle2, Shield, Sparkles, Layers } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-8 sm:p-20 bg-background text-foreground">
      {/* Brand Header */}
      <header className="w-full max-w-5xl flex justify-between items-center pb-8 border-b border-border">
        <div className="flex flex-col">
          <span className="font-serif text-3xl sm:text-4xl tracking-widest uppercase font-medium text-primary">
            M I R A
          </span>
          <span className="text-xs uppercase tracking-widest text-muted-foreground mt-1">
            Contemporary Indian Apparel
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-mira-success bg-mira-surface px-3 py-1.5 border border-border">
          <span className="inline-block w-2 h-2 rounded-full bg-mira-success animate-pulse" />
          Technical Foundation Active
        </div>
      </header>

      {/* Hero Statement */}
      <section className="w-full max-w-3xl my-16 text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 text-xs uppercase tracking-widest border border-border bg-card mb-6 text-accent">
          <Sparkles className="w-3.5 h-3.5 text-mira-bronze" />
          Manufacturer-Owned D2C Platform
        </div>
        <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-primary leading-tight">
          Quiet luxury, honest textiles & accessible contemporary tailoring.
        </h1>
        <p className="mt-6 text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
          Stage 1 project foundation initialized. Built on Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, and Prisma ORM.
        </p>
      </section>

      {/* Foundation Architecture Pillars */}
      <section className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-6 my-8">
        <div className="p-6 bg-card border border-border flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-none bg-mira-surface flex items-center justify-center text-primary mb-4 border border-border">
              <CheckCircle2 className="w-4 h-4 text-mira-bronze" />
            </div>
            <h3 className="font-serif text-lg font-medium text-primary mb-2">
              Zero Developer Dependency
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Full portal-managed catalogue with Cloudinary media storage and instant on-demand cache revalidation.
            </p>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-6 block">
            Next.js ISR + Cloudinary CDN
          </span>
        </div>

        <div className="p-6 bg-card border border-border flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-none bg-mira-surface flex items-center justify-center text-primary mb-4 border border-border">
              <Layers className="w-4 h-4 text-mira-bronze" />
            </div>
            <h3 className="font-serif text-lg font-medium text-primary mb-2">
              Indian Sizing & Own-Facility QC
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Finished garment measurements in cm with dual inch display, versioned tech packs, and strict QC inspection gates.
            </p>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-6 block">
            PostgreSQL + Prisma ORM
          </span>
        </div>

        <div className="p-6 bg-card border border-border flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-none bg-mira-surface flex items-center justify-center text-primary mb-4 border border-border">
              <Shield className="w-4 h-4 text-mira-bronze" />
            </div>
            <h3 className="font-serif text-lg font-medium text-primary mb-2">
              Financial Correctness
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Monetary values stored in integer paise with atomic stock reservation and dedicated GST calculation engine.
            </p>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-6 block">
            Signed BIGINT + Decimal.js
          </span>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full max-w-5xl pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center text-xs text-muted-foreground gap-4">
        <span>© 2026 MIRA Apparel Ltd. All rights reserved.</span>
        <div className="flex gap-6">
          <Link href="/api/health" className="hover:text-primary transition-colors">
            Health Check API
          </Link>
          <span className="text-border">|</span>
          <span>Stage 1: Technical Foundation</span>
        </div>
      </footer>
    </main>
  );
}
