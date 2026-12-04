# MIRA — 12-Stage Development Roadmap Reference & Master Blueprint

> **Notice:** This document is the 100% exact, verbatim reference copy of the 12 controlled implementation stages, master instructions, stage prompts, and development guidelines provided by the project owner.

---

For MIRA, I recommend building the website through 12 controlled implementation stages, using Google Antigravity as your development agent.

The important distinction is that we are not just building a website that looks like Myntra or Meesho. We are building an actual business platform for MIRA, where:
1. Customers can discover and purchase clothing.
2. You can manage the entire product catalogue without touching the codebase.
3. You can manage manufacturing output, finished-goods inventory and stock.
4. You can process orders, payments, shipments, returns and exchanges.
5. You can operate the business through an admin dashboard.
6. The website can be deployed and maintained without requiring a developer for routine operations.
I have used your earlier eight/nine-phase plan as the foundation, but reorganized it to make implementation safer and more manageable.

---

# MIRA — Complete Development Roadmap
Development progress
12 stages

1. Planning and architecture
   Stage 0 · Requirements, features, design and architecture
2. Project foundation
   Stage 1 · Next.js, dependencies, database connection and Git
3. Database and backend
   Stage 2 · Database schema, APIs, business logic and security
4. Design system
   Stage 3 · Branding, components and responsive layouts
5. Customer storefront
   Stage 4 · Homepage, catalogue, search, filters and product pages
6. Authentication and accounts
   Stage 5 · Login, registration, profiles and addresses
7. Admin management portal
   Stage 6 · Products, images, variants, inventory and dashboard
8. Cart and checkout
   Stage 7 · Cart, coupons, checkout and payments
9. Orders and fulfilment
   Stage 8 · Shipping, tracking, cancellations and returns
10. Manufacturing and stock management
    Stage 9 · Production records, quality checks and finished goods
11. Testing and optimization
    Stage 10 · Security, performance, SEO and automated testing
12. Production deployment
    Stage 11 · Hosting, database, domain and launch

---

# Part 1. Instructions to give Antigravity
Before starting, open your MIRA project folder in Antigravity.

If you already have a partially developed project, do not create another project or overwrite existing work. The agent must inspect the existing codebase first.

## Master instruction — Give this first
This instruction establishes how the agent should work throughout the project.

### MIRA — MASTER DEVELOPMENT INSTRUCTIONS
You are acting as a senior software architect, full-stack developer, database engineer, UI/UX designer and QA engineer.

Your responsibility is to build a production-ready, manufacturer-owned, direct-to-consumer (D2C) e-commerce platform for MIRA, an Indian clothing brand.

MIRA manufactures its own clothing and sells directly to customers. This is NOT a multi-vendor marketplace, dropshipping platform or supplier-fulfilled store.

#### Core Business Requirements
- Brand: MIRA
- Business model: Manufacturer-owned D2C
- Market: India
- Product categories: Men and Women
- Initial positioning: Affordable fashion, generally below ₹2,000
- Currency: INR
- Country-specific requirements: Indian addresses, PIN codes, sizing, GST and Indian payment methods.
- MIRA controls its products, manufacturing, pricing, branding, quality and inventory.

#### Technology Direction
Use the following architecture:
- Next.js (App Router, latest compatible stable version)
- TypeScript
- Tailwind CSS
- shadcn/ui
- PostgreSQL
- Prisma ORM
- Auth.js or an appropriate compatible authentication implementation
- Zustand for client-side shopping state
- Zod for validation
- React Hook Form
- Cloudinary for product image storage
- Razorpay for online payments
- Cash on Delivery support
- Resend for transactional emails
- Vercel for application hosting
- GitHub for version control

Do not blindly install outdated packages. Select mutually compatible stable versions and document the decisions.

#### Most Important Business Requirement
The website must be independently manageable by non-technical staff.

Once the website is deployed, adding, editing, publishing, archiving or removing products must NOT require:
- Modifying source code.
- Editing database records manually.
- Redeploying the website.
- Asking a developer to add products.

All catalogue operations must be available through a secure admin portal.

An authorized admin must be able to upload product images, enter product descriptions, add sizes and colours, configure SKU-level stock, update pricing, manage discounts, enter garment measurements, edit SEO information, save drafts, preview products and publish them.

All storefront content must be dynamically retrieved from the database.

#### Engineering Rules
1. Inspect the existing project before making changes.
2. Follow the approved project architecture.
3. Never overwrite working functionality unnecessarily.
4. Never hardcode products, inventory, prices or business data.
5. Use reusable components and maintainable architecture.
6. Validate inputs using Zod.
7. Enforce permissions on the server.
8. Never expose secret credentials to the browser.
9. Use database transactions for critical business operations.
10. Implement proper loading, error and empty states.
11. Write automated tests for important business logic.
12. Do not use fake functionality in production features.
13. Do not claim that something works without testing it.
14. Maintain documentation throughout development.
15. Keep a clear record of completed and pending tasks.

#### Development Workflow
Work in independently testable stages.

Before each stage:
- Inspect the current implementation.
- Identify dependencies.
- Present an implementation plan.
- Identify the files that will be created or modified.
- Wait for my approval.

After each stage:
- Run linting.
- Run TypeScript checks.
- Run relevant tests.
- Verify the production build when appropriate.
- Document completed features and outstanding issues.
- Update DEVELOPMENT_ROADMAP.md.

Never start the next stage automatically.

Do not make production payments, deploy live services or perform irreversible operations without my explicit approval.

Prioritize correctness, security, scalability and maintainability over development speed.

---

# Part 2. Actual implementation prompts
These are the prompts you will give Antigravity individually.

Do not paste all 12 prompts together. Complete one stage, inspect the output, test it and approve it before moving forward.

## Stage 0 — Project planning and architecture
Start here  
Objective: Make the agent understand what it is building before writing code.

### STAGE 0 — MIRA PROJECT PLANNING AND ARCHITECTURE
Act as a senior software architect and e-commerce product designer.

We are starting the development of MIRA, a manufacturer-owned Indian clothing brand.

Before writing any application code, thoroughly analyze the project requirements.

MIRA manufactures its own products and sells directly to customers. We need a complete D2C e-commerce platform, not a marketplace.

#### Tasks
1. Define the complete functional requirements.
2. Define the customer shopping journey.
3. Define the admin operational journey.
4. Define the complete website sitemap.
5. Define the frontend and backend architecture.
6. Design the database entities and relationships.
7. Define the API structure.
8. Identify third-party integrations.
9. Define authentication and authorization.
10. Define product catalogue and variant management.
11. Define inventory and manufacturing workflows.
12. Define order, payment, shipping and return workflows.
13. Define the design system and UI direction.
14. Divide development into independently testable stages.

#### Required Documentation
Create:
- PROJECT_REQUIREMENTS.md
- DEVELOPMENT_ROADMAP.md
- DATABASE_DESIGN.md
- SYSTEM_ARCHITECTURE.md
- API_DESIGN.md
- DESIGN_SYSTEM.md
- THIRD_PARTY_INTEGRATIONS.md

#### Important Product Management Requirements
The admin must be able to manage products independently of developers.

The product architecture must support:
- Multiple product images.
- Product descriptions.
- Categories and subcategories.
- Sizes and colours.
- Individual SKU generation.
- Variant-specific stock.
- Prices and discounts.
- Indian garment measurements.
- Size charts.
- Fabric and material information.
- Care instructions.
- Product status: draft, published and archived.
- SEO information.

#### Design Direction
Create a premium, modern fashion e-commerce experience.

Use established fashion brands as functional references, not as designs to copy.

The design should have:
- Strong visual identity.
- Clean typography.
- Large product photography.
- Attractive product cards.
- Modern navigation.
- Excellent mobile experience.
- Consistent spacing and visual hierarchy.

Do not start implementation.

First present the architecture, documentation and development plan for my review.

Wait for approval.

Completion condition: You should have the architecture and documentation ready before coding starts.

---

## Stage 1 — Project initialization and technical foundation
Objective: Set up the actual development environment.

### STAGE 1 — PROJECT INITIALIZATION
Read all approved MIRA project documentation.

Initialize the application using the approved architecture.

#### Technology
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- PostgreSQL
- Prisma ORM
- Auth.js
- Zustand
- Zod
- React Hook Form
- Lucide React

#### Tasks
1. Initialize the Next.js application.
2. Configure TypeScript and Tailwind CSS.
3. Install compatible stable dependencies.
4. Configure shadcn/ui.
5. Set up Prisma.
6. Configure PostgreSQL connectivity.
7. Configure environment variables.
8. Set up Git and .gitignore.
9. Create a scalable project folder structure.
10. Configure global styles and design tokens.
11. Create reusable UI primitives.
12. Configure ESLint and formatting.
13. Configure error handling and logging.
14. Create a health-check endpoint.

#### Folder Structure
Organize the application into logical sections:
- app/
- components/
- components/ui/
- components/storefront/
- components/admin/
- lib/
- lib/auth/
- lib/db/
- lib/validations/
- services/
- hooks/
- store/
- prisma/
- public/
- types/

Adjust the structure where necessary based on Next.js conventions.

#### Environment Configuration
Create .env.example containing every required variable name.

Never commit actual secrets.

#### Verification
- Application starts successfully.
- Database connection works.
- Prisma client generates correctly.
- TypeScript checks pass.
- Lint checks pass.
- Production build succeeds.

Do not implement business functionality yet.

Update DEVELOPMENT_ROADMAP.md and report the results.

Completion condition: The blank application runs locally, connects to PostgreSQL and builds successfully.

---

## Stage 2 — Database and backend architecture
Objective: Establish the actual business data model.

### STAGE 2 — DATABASE AND BACKEND IMPLEMENTATION
Implement the approved MIRA database architecture using PostgreSQL and Prisma.

This is a single-brand clothing manufacturing and D2C e-commerce platform.

#### Database Modules
Create normalized database models for:
1. Users and authentication accounts.
2. Roles and permissions.
3. Customer addresses.
4. Categories and subcategories.
5. Products.
6. Product images.
7. Product variants.
8. SKU management.
9. Size charts and garment measurements.
10. Inventory.
11. Inventory movement history.
12. Shopping carts and cart items.
13. Wishlists.
14. Orders and order items.
15. Payment transactions.
16. Coupons and discounts.
17. Reviews and ratings.
18. Shipping and tracking.
19. Returns and exchanges.
20. Refunds.
21. GST invoices and credit notes.
22. Admin activity and audit logs.

#### Product Architecture
A product must support multiple variants.

Example:

Product: MIRA Oversized T-Shirt

Colours:
- Black
- White

Sizes:
- S
- M
- L
- XL
- XXL

Each size and colour combination must have its own SKU and inventory quantity.

#### Inventory Architecture
Distinguish between:
- Raw materials.
- Work in progress (WIP).
- Finished goods.

For the initial version, prioritize finished-goods inventory and maintain the architecture for incremental manufacturing functionality.

#### Important Requirements
- Use Decimal for monetary values.
- Use unique product slugs.
- Use unique SKUs.
- Add proper foreign keys.
- Add indexes.
- Maintain timestamps.
- Store historical product prices in order items.
- Store purchase-time delivery address snapshots.
- Maintain inventory movement records.
- Support database transactions.
- Prevent overselling through atomic stock operations.
- Maintain separate order and payment statuses.

#### Backend
Implement the foundational service and data-access layers.

Add validated server-side operations for essential entities.

Avoid putting all business logic inside route handlers.

#### Deliverables
- Complete Prisma schema.
- Database migrations.
- Seed script for development-only data.
- ER diagram.
- Database documentation.
- Basic backend service structure.

Run migrations and verify database relationships.

Do not create the storefront yet.

Completion condition: Database schema, migrations and core backend operations are working.

---

## Stage 3 — MIRA design system and website UI foundation
Objective: Establish the brand's actual visual identity before developing all the pages.

### STAGE 3 — MIRA DESIGN SYSTEM AND UI FOUNDATION
Implement the MIRA visual identity using the approved DESIGN_SYSTEM.md.

Act as an experienced fashion e-commerce UI/UX designer.

The website must feel like a professionally designed clothing brand, not a generic e-commerce template.

#### Design Requirements
Develop:
1. Brand typography.
2. Colour palette.
3. Button styles.
4. Form elements.
5. Navigation system.
6. Header and footer.
7. Product card components.
8. Product image galleries.
9. Category components.
10. Promotional banners.
11. Modal and drawer components.
12. Toast notifications.
13. Loading skeletons.
14. Responsive layouts.

#### Layout Requirements
Create the common layouts for:
- Customer-facing website.
- Authentication pages.
- Admin dashboard.

#### Visual Direction
- Modern fashion brand aesthetic.
- Premium and clean appearance.
- High-quality typography.
- Strong product photography.
- Consistent spacing.
- Clear visual hierarchy.
- Minimal unnecessary decoration.
- Mobile-first responsive design.

Create a consistent desktop, tablet and mobile experience.

Do not use random colours or inconsistent component styles.

Use reusable components throughout the project.

Do not populate the website with hardcoded production products.

Verify all common components visually before proceeding.

Completion condition: A consistent design system and reusable UI components are ready.

---

## Stage 4 — Customer-facing storefront
Main website  
Objective: Build the actual shopping experience.

### STAGE 4 — MIRA CUSTOMER STOREFRONT
Implement the complete customer-facing storefront.

Follow the approved architecture and design system.

All product information must come from PostgreSQL.

#### 1. Homepage
Implement:
- Main navigation.
- Hero section.
- Promotional banners.
- Shop by category.
- Men's collection.
- Women's collection.
- New arrivals.
- Trending products.
- Bestsellers.
- Featured collections.
- Promotional sections.
- Newsletter subscription.
- Footer.

#### 2. Product Catalogue
Implement:
- Product listing.
- Category navigation.
- Search.
- Price filters.
- Size filters.
- Colour filters.
- Sorting.
- Pagination.
- Product availability.
- Discount display.

#### 3. Product Details
Implement:
- Multiple product images.
- Image gallery.
- Image zoom.
- Product description.
- Product price.
- Discounted price.
- Colour selection.
- Size selection.
- Indian garment size chart.
- Fabric information.
- Care instructions.
- Stock availability.
- Product reviews.
- Add to cart.
- Buy now.
- Wishlist.

When a customer selects a different size or colour, show the correct SKU-level availability.

#### 4. Shopping Cart
Implement:
- Add products.
- Remove products.
- Update quantities.
- Preserve selected size and colour.
- Price summary.
- Discount calculation.
- Coupon interface.
- Cart persistence.

Support guest and authenticated customer carts.

#### Technical Requirements
- Server Components for SEO-friendly content.
- Client Components for interactive functionality.
- Database-driven catalogue.
- Optimized images.
- Responsive design.
- Loading states.
- Error states.
- Empty states.

All navigation elements and buttons must perform their actual intended actions.

Do not implement payment or final checkout processing yet.

Test the storefront using development seed data.

Completion condition: You can browse the website, explore products, select sizes and colours, and add products to the cart.

---

## Stage 5 — Authentication and customer accounts

### STAGE 5 — AUTHENTICATION AND CUSTOMER ACCOUNTS
Implement secure customer authentication.

#### Authentication
Support:
- Customer registration.
- Email and password login.
- Google OAuth.
- Password hashing.
- Forgot password.
- Password reset.
- Logout.
- Session management.

Use compatible Auth.js functionality.

#### Customer Account
Create:
- /account
- /account/profile
- /account/addresses
- /account/orders
- /account/wishlist
- /account/security

#### Address Management
Support:
- Customer name.
- Mobile number.
- House/building.
- Street.
- Locality.
- City.
- State.
- Indian PIN code.
- Default address.

Allow customers to add, edit and delete saved addresses.

#### Security
- Server-side route protection.
- Role-based authorization.
- Login rate limiting.
- Secure sessions.
- Input validation.
- Prevent access to another customer's personal information or orders.

Support both guest shopping and authenticated shopping.

Merge guest carts safely when customers log in.

Test all authentication and account-management operations.

Completion condition: Customers can create accounts, log in, manage addresses and view their account information.

---

## Stage 6 — Admin dashboard and product management
Critical business requirement  
This is arguably the most important stage for your business.  
The website must not depend on developers every time you manufacture a new product.

### STAGE 6 — MIRA ADMIN DASHBOARD AND PRODUCT MANAGEMENT
Build a complete, secure, production-oriented administration portal.

The admin dashboard must allow non-technical business staff to operate the website without modifying code.

Route: `/admin`  
Only authorized ADMIN users can access this section.

#### 1. Admin Dashboard
Display:
- Total revenue.
- Total orders.
- Pending orders.
- Completed orders.
- Total products.
- Active products.
- Low-stock products.
- Bestselling products.
- Recent orders.
- Inventory overview.

#### 2. Product Management
Create:
- `/admin/products`
- `/admin/products/new`
- `/admin/products/[id]/edit`

The admin must be able to create, edit, publish, archive and delete products through the interface.

##### Product Creation Form
Provide fields for:

**Basic information:**
- Product name.
- Product subtitle.
- Product description.
- Category.
- Subcategory.
- Brand.
- Collection.
- Tags.

**Product media:**
- Upload multiple images.
- Set primary image.
- Reorder images.
- Remove images.
- Preview images.

**Product specifications:**
- Fabric.
- Material.
- Fit.
- Pattern.
- Sleeve type.
- Neck type.
- Care instructions.
- Country of origin.

**Pricing:**
- Selling price.
- MRP.
- Discount.
- Tax configuration.

**Variants:**
- Multiple sizes.
- Multiple colours.
- SKU.
- Barcode where applicable.
- Individual stock quantity.
- Variant-specific images where required.

**Sizing:**
- Indian clothing sizes.
- Garment measurements in centimetres.
- Size chart.
- Fit guidance.

**SEO:**
- SEO title.
- Meta description.
- Product URL slug.

**Publishing:**
- Save as draft.
- Preview.
- Publish.
- Unpublish.
- Archive.

#### 3. Image Upload
Integrate Cloudinary.

The admin should be able to:
- Select images from their computer.
- Upload multiple images.
- Preview uploaded images.
- Reorder images.
- Remove images.
- Select a primary product image.

Implement secure server-side signed uploads.

Never expose Cloudinary API secrets.

#### 4. Category Management
Allow admins to:
- Create categories.
- Edit categories.
- Create subcategories.
- Upload category images.
- Change category display order.
- Activate/deactivate categories.

#### 5. Inventory Management
Display stock by:
- Product.
- Colour.
- Size.
- SKU.

Support stock adjustments and inventory movement history.

#### 6. Admin User Experience
Design forms that a non-technical person can understand.

Use clear labels, helpful instructions, validation messages and confirmation dialogs.

Make the product creation process straightforward.

#### 7. Most Important Acceptance Test
After implementation, demonstrate this complete workflow:
1. Open `/admin`.
2. Log in as an administrator.
3. Click Add Product.
4. Enter product details.
5. Upload product images.
6. Add sizes and colours.
7. Configure individual SKU stock.
8. Set prices.
9. Save as draft.
10. Preview the product.
11. Publish the product.
12. Open the customer storefront.
13. Verify that the new product appears automatically.

The product must be available on the website without any code modification, manual database edit or redeployment.

All changes must persist in PostgreSQL.

Do not mark this stage complete until the entire workflow has been tested.

Completion condition: A non-technical person can independently add and publish a completely new product.

This is a mandatory acceptance test, not just a UI demonstration.

---

## Stage 7 — Checkout and payments

### STAGE 7 — CHECKOUT AND PAYMENT INTEGRATION
Implement the complete checkout system for Indian customers.

#### Checkout
Create:
- Address selection.
- New address creation.
- Order summary.
- Product and variant summary.
- Quantity validation.
- Coupon application.
- Subtotal calculation.
- Discount calculation.
- GST calculation.
- Shipping charge calculation.
- Final payable amount.

All calculations must be validated server-side.

#### Payment Methods
Support:
1. Razorpay.
2. Cash on Delivery.

#### Razorpay
Implement:
- Server-side Razorpay order creation.
- Payment checkout modal.
- Server-side signature verification.
- Payment status verification.
- Razorpay webhook handling.
- Duplicate event prevention.
- Failed payment handling.
- Abandoned checkout handling.

Never expose secret keys.

Never mark an order as paid solely based on a frontend callback.

#### Order Creation
- Generate unique order numbers.
- Store purchase-time product prices.
- Store selected variants.
- Store delivery address snapshots.
- Validate available stock.
- Prevent overselling.
- Use database transactions.
- Make payment processing idempotent.
- Maintain payment and order statuses separately.

#### COD
Allow customers to place eligible Cash on Delivery orders.

Add configurable COD availability and restrictions.

#### Testing
Use Razorpay test credentials.

Test successful payments, failed payments, duplicate callbacks and webhook processing.

Do not enable live payments without my explicit approval.

Completion condition: A customer can complete a test purchase using Razorpay test mode or COD.

---

## Stage 8 — Shipping, orders, returns and notifications

### STAGE 8 — ORDER FULFILMENT AND POST-PURCHASE MANAGEMENT
Implement the complete order management and fulfilment system.

#### 1. Order Management
Admin must be able to:
- View all orders.
- Search orders.
- Filter by status.
- View order details.
- View customer details.
- View payment status.
- Update fulfilment status.
- Add internal notes.
- Cancel eligible orders.

#### 2. Shipping
Prepare integration with an Indian shipping provider such as Shiprocket.

Support:
- Shipping charge calculation.
- Shipment creation.
- Tracking number.
- Courier information.
- Tracking URL.
- Shipment status.
- Delivery confirmation.

Make shipping integration configurable.

#### 3. Customer Order Tracking
Create:
- Customer order history.
- Individual order details.
- Order status timeline.
- Tracking information.
- Estimated delivery information where available.

#### 4. Returns and Exchanges
Implement:
- Return request.
- Exchange request.
- Return reason.
- Return eligibility rules.
- Admin approval/rejection.
- Return status.
- Refund initiation.
- Exchange fulfilment.
- Inventory reconciliation.

Support partial refunds where applicable.

#### 5. Notifications
Integrate Resend for:
- Order confirmation.
- Payment confirmation.
- Shipment notification.
- Delivery notification.
- Cancellation notification.
- Return updates.
- Refund notification.

Prepare the architecture for WhatsApp notifications as a future integration.

Ensure notifications are triggered from verified business events, not simply frontend actions.

Test all important order workflows.

Completion condition: Orders can be managed from placement to delivery, including cancellation and return workflows.

---

## Stage 9 — MIRA manufacturing and inventory management
This is where MIRA becomes more than a standard online clothing store.  
Because you manufacture your own products, the system should eventually connect production and finished-goods inventory.  
However, do not build a full ERP system in the first release.

### STAGE 9 — MIRA MANUFACTURING AND INVENTORY MODULE
Extend the existing application with basic manufacturing and inventory operations.

MIRA operates its own manufacturing facility.

Build this module incrementally without introducing unnecessary ERP complexity.

#### 1. Manufacturing Records
Allow administrators to record:
- Production batch number.
- Product.
- Production start date.
- Production completion date.
- Planned quantity.
- Actual quantity produced.
- Responsible person.
- Production status.
- Internal notes.

#### 2. Production Stages
Support a basic workflow:
- Production planned.
- Production in progress.
- Quality inspection.
- Completed.
- Rejected or partially rejected.

#### 3. Quality Control
Record:
- Inspected quantity.
- Approved quantity.
- Rejected quantity.
- Defect category.
- Quality notes.

Only approved finished goods should enter sellable inventory.

#### 4. Inventory Management
Distinguish between:
- Raw materials.
- Work in progress (WIP).
- Finished goods.
- Reserved stock.
- Damaged stock.
- Rejected stock.

For the initial implementation, prioritize finished-goods inventory and basic production receipts.

#### 5. Inventory Movements
Maintain records for:
- Production receipts.
- Manual stock adjustments.
- Order reservations.
- Dispatch deductions.
- Customer returns.
- Restocked items.
- Damaged items.
- Rejected items.

#### 6. Admin Dashboard
Display:
- Total finished goods.
- Available stock.
- Reserved stock.
- Low-stock alerts.
- Production batches.
- Recently received stock.
- Damaged and rejected stock.

#### 7. Important Requirements
Inventory must remain consistent between manufacturing and e-commerce operations.

Prevent overselling.

Do not automatically add rejected products to sellable stock.

Every stock change must have an auditable transaction record.

Keep raw-material and advanced production planning functionality extensible for future development.

Test production receipts, stock reservations, dispatches and returns.

Completion condition: You can record a production batch, approve finished garments and see the corresponding inventory update.

---

## Stage 10 — Complete testing, security and optimization

### STAGE 10 — COMPLETE QA, SECURITY AND PERFORMANCE AUDIT
Conduct a comprehensive audit of the entire MIRA platform.

Do not simply review the code. Run actual tests.

#### Functional Testing
Test:
- Homepage.
- Product catalogue.
- Search.
- Filters.
- Product variants.
- Cart.
- Wishlist.
- Registration.
- Login.
- Customer accounts.
- Address management.
- Product creation.
- Product editing.
- Product publishing.
- Image uploading.
- Inventory management.
- Checkout.
- Razorpay.
- COD.
- Order management.
- Shipping.
- Tracking.
- Returns.
- Refunds.
- Manufacturing records.
- Admin permissions.

#### Automated Testing
Implement:
- Unit tests.
- Backend integration tests.
- Database tests.
- End-to-end tests using Playwright.

#### Security Audit
Check:
- Authentication.
- Server-side authorization.
- Admin route protection.
- Input validation.
- SQL injection risks.
- XSS.
- CSRF where applicable.
- Rate limiting.
- Secure image uploads.
- Payment signature verification.
- Webhook verification.
- Secret exposure.
- Customer data access restrictions.

#### Performance
Optimize:
- Product images.
- Page loading.
- Database queries.
- Caching.
- Lazy loading.
- Mobile responsiveness.
- Core Web Vitals.

#### SEO
Implement:
- Dynamic product metadata.
- Open Graph images.
- Product structured data.
- Sitemap.
- Robots.txt.
- Canonical URLs.
- SEO-friendly product slugs.

#### Final QA Report
Create QA_REPORT.md containing:
- Tests performed.
- Tests passed.
- Tests failed.
- Bugs identified.
- Bugs fixed.
- Remaining issues.
- Security findings.
- Performance findings.

Run the production build.

Do not claim that the application is production-ready if critical or high-priority issues remain unresolved.

Completion condition: Critical customer journeys pass automated and manual tests.

---

## Stage 11 — Production deployment and launch
Launch stage

### STAGE 11 — MIRA PRODUCTION DEPLOYMENT
Prepare the MIRA platform for real-world production deployment.

#### Hosting Architecture
- Application: Vercel.
- Database: Neon or Supabase PostgreSQL.
- Image storage: Cloudinary.
- Payments: Razorpay.
- Email: Resend.
- Repository: GitHub.
- Domain: MIRA custom domain.

#### Tasks
1. Prepare the production environment.
2. Configure production environment variables.
3. Configure production PostgreSQL.
4. Configure database migrations.
5. Configure Cloudinary production settings.
6. Configure Razorpay test/live environments.
7. Configure verified payment webhooks.
8. Configure Resend and email domain authentication.
9. Connect GitHub to Vercel.
10. Configure the custom domain.
11. Configure HTTPS.
12. Verify all production routes.
13. Configure logging and error monitoring.
14. Establish database backup procedures.
15. Verify robots.txt and sitemap.xml.
16. Run the complete production smoke test.

#### Security
- No secrets in GitHub.
- No secrets in frontend bundles.
- Secure production cookies.
- Correct CORS configuration.
- Secure admin access.
- Production database permissions.
- Verified webhook endpoints.

#### Launch Verification
Test:
- Homepage.
- Product browsing.
- Product creation through admin.
- Product publishing.
- Image loading.
- Customer registration.
- Checkout.
- Test payment.
- Order creation.
- Admin order management.
- Mobile experience.

Do not enable live payments or perform irreversible production actions without my approval.

#### Documentation
Create:
- DEPLOYMENT_GUIDE.md
- ENVIRONMENT_VARIABLES.md
- PRODUCTION_CHECKLIST.md
- ADMIN_USER_GUIDE.md
- BACKUP_AND_RECOVERY.md

Provide the final deployment report, including all remaining manual configuration steps.

The final result must be a functioning, hosted MIRA e-commerce platform.

---

# Part 3. Additional prompts you should use during development
The 12 stages are the main development prompts. However, coding agents sometimes declare a task complete even when the implementation has not been properly verified.

Use these additional prompts when needed.

## A. After every stage — Verification prompt
Before proceeding to the next development stage, perform an independent verification of the current stage.
1. Compare the implementation against the original requirements.
2. Inspect all modified files.
3. Run lint and TypeScript checks.
4. Run the relevant automated tests.
5. Verify database operations.
6. Test the actual functionality in the browser where applicable.
7. Identify incomplete features.
8. Identify security and performance concerns.
9. Fix issues introduced by the current implementation.
10. Update DEVELOPMENT_ROADMAP.md.

Create a stage completion report.

Separate:
- Fully implemented and tested.
- Implemented but not fully tested.
- Not implemented.
- Blocked by missing credentials or external configuration.

Do not proceed to the next stage until I approve the report.

## B. When the agent introduces bugs
Stop adding new features.

Act as a senior debugging engineer.

Inspect the current codebase and identify the root cause of the reported issues.

Do not introduce unnecessary architectural changes.

Reproduce the problem, inspect the relevant code, implement the smallest reliable fix, and run regression tests.

Verify that previously working functionality remains intact.

Explain:
- Root cause.
- Files modified.
- Fix implemented.
- Tests performed.
- Remaining issues.

Do not proceed with new development until the existing functionality works correctly.

## C. When you want the agent to improve the UI
Perform a professional UI/UX audit of the current MIRA website.

Evaluate it as a premium fashion e-commerce experience.

Inspect:
- Homepage layout.
- Typography.
- Colour consistency.
- Navigation.
- Product cards.
- Product imagery.
- Product detail layout.
- Shopping experience.
- Mobile responsiveness.
- Spacing and alignment.
- Loading states.
- Empty states.
- Overall visual consistency.

Identify areas that look generic, unfinished or template-generated.

Improve the actual implementation while preserving existing functionality, database integration and business logic.

Do not replace working functionality with static mockups.

Test the revised pages at desktop, tablet and mobile resolutions.

---

# Part 4. What the final MIRA platform should contain
This is the intended end result.

## 1. Customer-facing website
Customers should be able to:
- Discover men's and women's collections.
- Browse products.
- Search and filter.
- View product details and measurements.
- Select size and colour.
- Add products to cart and wishlist.
- Place orders.
- Make payments.
- Track orders.
- Request returns and exchanges.

## 2. Admin management portal
You should be able to:
- Add new products.
- Upload product photographs.
- Manage product descriptions.
- Add sizes and colours.
- Set individual variant prices and stock.
- Publish or archive products.
- Manage categories.
- View orders.
- Manage inventory.
- View sales analytics.

## 3. Manufacturing and operations portal
You should be able to:
- Record production batches.
- Record garments manufactured.
- Track quality inspection.
- Receive finished goods into inventory.
- Track rejected and damaged products.
- Reconcile stock after sales and returns.

---

# Part 5. Technology and service accounts you will need
Create these accounts progressively. You do not need to configure everything on day one.

| Service | Purpose | When needed |
|---|---|---|
| **GitHub** | Source code and version control | Stage 1 |
| **Vercel** | Website hosting | Stage 11 |
| **Neon** | PostgreSQL database | Stage 1–2 |
| **Cloudinary** | Product images | Stage 6 |
| **Razorpay** | Online payments | Stage 7 |
| **Resend** | Transactional emails | Stage 8 |
| **Shiprocket** | Shipping and tracking | Stage 8 |

These are proposed services, not accounts already configured.

---

# Part 6. How I recommend you actually work with Antigravity
Follow this exact workflow:

## Your development cycle
1. **Give the stage prompt:** Paste the complete prompt into Antigravity.
2. **Review its implementation plan:** Check the proposed files, dependencies, architecture and potential risks.
3. **Approve implementation:** Allow the agent to make changes.
4. **Run and inspect:** Start the application, inspect the browser and test the features.
5. **Run verification:** Give it the verification prompt and inspect its report.
6. **Create a Git checkpoint:** Commit the completed stage before starting another.
7. **Move to the next stage:** Only after the current stage is working.

## My recommendation: Pay special attention to these three stages

| Stage | Why it matters |
|---|---|
| **Stage 2 – Database** | Poor database design creates expensive problems later. |
| **Stage 6 – Admin portal** | This makes MIRA independently manageable without developers. |
| **Stage 7 – Payments** | Financial operations must be correct and secure. |

One additional architectural decision: keep the manufacturing module incremental. Build the storefront, finished-goods inventory and product management first. You can extend manufacturing operations without turning the initial project into a complicated ERP.

## What you should do right now
Start with only Master Instruction + Stage 0.

Do not ask Antigravity to write code yet.

Once it generates the architecture and documentation, review those files before approving Stage 1.

The first milestone is not a beautiful homepage. It is having a sound architecture that will allow MIRA to operate as a real clothing business without depending on developers for routine product and order management.
