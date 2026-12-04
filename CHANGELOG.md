# Changelog

All notable changes, architectural milestones, and new features implemented in **MIRA** are documented in this file stage-by-stage and commit-by-commit.

---

## [Stage 1] — Project Initialization & Technical Foundation (2026-11-16 / Synced 2026-12-04)

### New Features & Foundations Added
- **Next.js App Router + TypeScript Application:** Initialized Next.js `15.1.7` with React `19`, TypeScript `5.7.3`, and strict compiler checking (`npm run typecheck`).
- **Design System Tokens & Styling:** Configured Tailwind CSS `3.4.17` (`tailwind.config.ts`) and `app/globals.css` with MIRA's Warm Stone & Quiet Luxury palette (`#F7F5F0` canvas, `#EFECE6` surface, `#181816` primary ink, `#8C5E3C` bronze accent), Cormorant Garamond / Plus Jakarta Sans font stacks, and 3:4 portrait aspect ratios.
- **UI Primitives (`components/ui/`):** Added reusable `Button` (`components/ui/button.tsx`), `Badge` (`components/ui/badge.tsx`), and `Card` (`components/ui/card.tsx`) primitives built with `class-variance-authority` and `cn()` (`lib/utils.ts`).
- **Financial & Domain Shared Utilities:** Implemented `formatPaiseToINR` in `lib/utils.ts` and shared domain types (`Gender`, `Role`, `Currency`, `Paise`, `PriceTier`, `HealthCheckResponse`) in `types/index.ts`.
- **Database & Environment Plumbing:** Configured `prisma/schema.prisma` (PostgreSQL datasource with `DATABASE_URL` / `DIRECT_URL` and initial `SystemHealth` model), Prisma singleton client (`lib/db/prisma.ts`), and Zod env schema (`lib/validations/env.ts`) backed by `.env.example`.
- **Health Check Endpoint & Splash Page:** Added `GET /api/health` (`app/api/health/route.ts`) reporting runtime health, API status, database status/latency, and response time metrics; added Stage 1 technical foundation overview at `app/page.tsx`.
- **Scalable Directory Structure & Quality Gates:** Created modular directories (`components/storefront/`, `components/admin/`, `lib/auth/`, `services/`, `hooks/`, `store/`, `public/`), configured ESLint flat config (`eslint.config.mjs`), and verified `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm run build`.
- **Repository & Documentation Setup:** Added `README.md` and `CHANGELOG.md` and pushed Stage 0 + Stage 1 baseline to GitHub (`origin/main`).

---

## [Stage 0] — Planning & Architecture Specification (2026-11-16)

### Specifications Created
- **`AGENTS.md`:** Established non-negotiable business invariants (manufacturer-owned D2C, tiered pricing, Indian finished-garment sizing in cm, lean QC gate, portal-managed zero-developer catalogue, `ShippingProvider` abstraction, integer paise & `decimal.js`, GST isolation).
- **`DEVELOPMENT_ROADMAP.md` & `MIRA_12_STAGES_ROADMAP_REFERENCE.md`:** Established the 12-stage controlled implementation roadmap and progress tracker.
- **`docs/PROJECT_REQUIREMENTS.md`:** Defined functional scope, pricing tiers, sitemap, customer journeys, and admin journeys.
- **`docs/SYSTEM_ARCHITECTURE.md`:** Specified the modular monolith, Next.js on-demand cache revalidation, Cloudinary signed upload flow, shipping abstraction, GST invoicing module, and cost ledger isolation.
- **`docs/DATABASE_DESIGN.md`:** Designed the 32-entity normalized PostgreSQL schema and ERD.
- **`docs/API_DESIGN.md`:** Defined REST/App Router API endpoints for Storefront, Admin Portal, and Webhooks.
- **`docs/DESIGN_SYSTEM.md`:** Defined Quiet Luxury visual tokens, typography scale, and 9 screen wireframes including the 5-step non-technical Admin Product Builder.
- **`docs/THIRD_PARTY_INTEGRATIONS.md` & `docs/EXECUTION_PLAN.md`:** Documented external integration contracts (Cloudinary, Razorpay, Shiprocket, Resend, Vercel, Neon) and execution gates.
