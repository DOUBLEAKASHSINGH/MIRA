# MIRA

> **Contemporary Indian Fashion D2C Platform (Manufacturer-Owned)**  
> Quiet luxury, honest textiles & accessible contemporary tailoring — designed, cut, stitched, inspected, and dispatched directly from MIRA's own facility.

---

## Current Status

- **Active Phase:** Stage 1 Completed & Verified — Ready for **Stage 2 (Database & Backend Architecture)**
- **Roadmap Tracker:** [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md)
- **Stage-by-Stage Commit Log:** [`CHANGELOG.md`](CHANGELOG.md)
- **Engineering Guardrails:** [`AGENTS.md`](AGENTS.md)

| Stage | Name | Status |
|---|---|---|
| Stage 0 | Project Planning & Architecture | Completed |
| Stage 1 | Project Initialization & Technical Foundation | Completed |
| Stage 2 | Database & Backend Architecture | Ready to Start |
| Stage 3–11 | Design System through Production Deployment | Pending |

---

## Core Business & Architectural Principles

1. **Manufacturer-Owned D2C (Zero Dropshipping):** MIRA designs, cuts, stitches, finishes, inspects, and dispatches all men's and women's apparel from its own operated facility.
2. **Accessible Tiered Pricing Spectrum:**
   - **Accessible Everyday Essentials:** ₹790 – ₹1,890
   - **Core Contemporary & Tailored Separates:** ₹1,990 – ₹3,490
   - **Elevated Capsule, Co-ords & Outerwear:** ₹3,490 – ₹5,490
3. **100% Portal-Managed Catalogue:** Non-technical admins can create, edit, upload/reorder images (Cloudinary), manage SKU variants, preview, publish, and archive products entirely via `/admin` with Next.js on-demand cache revalidation (`revalidateTag` / `revalidatePath`).
4. **Indian-Market Finished-Garment Sizing Engine:** Measurements stored in centimetres (`cm`) with customer `cm / in` toggle, garment-specific measurement points, and tolerance-checked QC gates.
5. **Lean Own-Facility Manufacturing & QC Gate:** Batch tracking across `Cutting → Stitching → Finishing → QC`; only QC-accepted output enters sellable finished-goods stock.
6. **Financial & Tax Precision:** Monetary values stored in PostgreSQL signed `BIGINT` integer paise (`1 INR = 100 paise`), calculations performed with `decimal.js`, dynamic CGST+SGST vs. IGST invoicing (`src/lib/tax/`), and strict isolation of internal manufacturing cost ledgers from customer endpoints.
7. **Provider-Independent Shipping:** `ShippingProvider` abstraction supporting `MockShippingProvider` and `ShiprocketAdapter`, paired with canonical ISO 3166-2 (`IN-DL`) + 2-digit GST state codes (`07`).

---

## Technology Stack

- **Framework:** Next.js `15.1.7` (App Router), React `19`, TypeScript `5.7.3`
- **Styling & UI:** Tailwind CSS `3.4.17`, `tailwindcss-animate`, `class-variance-authority`, `clsx`, `tailwind-merge`, Lucide React
- **Database & ORM:** PostgreSQL + Prisma ORM (`@prisma/client` / `prisma`)
- **Auth & Validation:** Auth.js (`next-auth`), `bcryptjs`, Zod, React Hook Form (`@hookform/resolvers`)
- **State & Financial Math:** Zustand, `decimal.js`
- **Managed Media, Payments & Logistics (Planned/Configured):** Cloudinary, Razorpay, Shiprocket (`ShippingProvider` adapter), Resend

---

## Project Structure

```text
MIRA/
├── app/
│   ├── api/health/route.ts    # Runtime & database connectivity health check
│   ├── globals.css            # Warm Stone & Quiet Luxury design tokens
│   ├── layout.tsx             # Root layout & typography setup
│   └── page.tsx               # Stage 1 technical foundation landing page
├── components/
│   ├── ui/                    # Reusable UI primitives (Button, Badge, Card)
│   ├── storefront/            # Customer storefront components (Stage 3+)
│   └── admin/                 # Admin portal components (Stage 6+)
├── lib/
│   ├── auth/                  # Authentication helpers (Stage 5+)
│   ├── db/prisma.ts           # PrismaClient singleton
│   ├── validations/env.ts     # Zod environment configuration validator
│   └── utils.ts               # Tailwind `cn` helper & `formatPaiseToINR`
├── prisma/
│   └── schema.prisma          # PostgreSQL datasource & Stage 1 SystemHealth model
├── services/                  # Domain business logic & repositories (Stage 2+)
├── hooks/                     # Custom React hooks
├── store/                     # Zustand client stores
├── types/index.ts             # Shared domain types (Gender, Role, Paise, PriceTier)
├── docs/                      # Stage 0 architecture, ERD, API & UI/UX specs
├── AGENTS.md                  # Non-negotiable engineering & domain rules
├── CHANGELOG.md               # Commit-by-commit changes and new features per stage
├── DEVELOPMENT_ROADMAP.md     # Live 12-stage progress tracker
└── .env.example               # Placeholder environment variables template
```

---

## Local Setup & Verification

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and populate your local PostgreSQL and service credentials (never commit `.env`).
3. **Generate Prisma client:**
   ```bash
   npx prisma generate
   ```
4. **Run quality checks & build:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```
5. **Start development server:**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000` and `http://localhost:3000/api/health`.

---

## Documentation Index

- [`docs/PROJECT_REQUIREMENTS.md`](docs/PROJECT_REQUIREMENTS.md) — Functional requirements, sitemap, user & admin journeys
- [`docs/SYSTEM_ARCHITECTURE.md`](docs/SYSTEM_ARCHITECTURE.md) — Modular monolith, cache revalidation, shipping & GST architecture
- [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) — 32-entity normalized relational database design & ERD
- [`docs/API_DESIGN.md`](docs/API_DESIGN.md) — Storefront, Admin, and Webhook API contracts
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — Quiet Luxury design system, palette, typography & wireframes
- [`docs/THIRD_PARTY_INTEGRATIONS.md`](docs/THIRD_PARTY_INTEGRATIONS.md) — Cloudinary, Razorpay, Shiprocket, Resend, Vercel & Neon setup
- [`docs/EXECUTION_PLAN.md`](docs/EXECUTION_PLAN.md) — Detailed milestone execution plan
