# Product Requirements Document (PRD)
## Enterprise Offline-First Shop Management Application
### Version 2.0 — Feature Improvements & Market Readiness

**Prepared for:** Antigravity Development Team  
**Document Type:** Feature Requirements & Improvement Specification  
**Date:** April 2026  
**Status:** Ready for Development

---

## Table of Contents

1. Executive Summary
2. Market Positioning & Sellability Analysis
3. Critical Improvements (Must-Have)
4. New Feature Specifications
5. Monetization & Packaging Recommendations
6. Technical Debt & Architecture Improvements
7. Acceptance Criteria Summary

---

## 1. Executive Summary

The current application is a solid Offline-First POS and Shop Management system with a strong technical foundation. To position it for commercial sale, the product requires UX hardening, reporting capabilities, multi-user support, and vertical-specific features that justify enterprise pricing.

This document outlines all improvements and new features with detailed requirements for the Antigravity development team to implement.

**Target Buyers:**
- Independent retail stores and kirana shops in India
- Multi-outlet franchise businesses
- Distributors and wholesale traders
- Pharmacy and medical supply shops

---

## 2. Market Positioning & Sellability Analysis

### 2.1 Current Strengths
- Robust offline-first architecture is a real differentiator in low-connectivity regions
- Clean modular codebase is developer-friendly for customization
- INR localization makes it relevant for the Indian market
- PWA install capability reduces friction for non-technical users

### 2.2 Gaps That Block Sale Today
- No reporting or analytics — buyers cannot justify purchase without business insights
- No multi-user or role-based access — businesses with staff cannot use this safely
- No customer management — repeat business tracking is a basic expectation
- No invoice/receipt printing — legally required for most business types
- No expense tracking — incomplete financial picture
- No backup/restore UI — data safety concerns block trust

---

## 3. Critical Improvements (Must-Have Before Sale)

---

### FEAT-001: Printable Invoice & Receipt System

**Priority:** P0 — Blocker  
**Effort Estimate:** Medium (5–8 days)

#### Background
Businesses in India are legally required to issue GST-compliant bills. The absence of any print or PDF output makes the app unusable for formal businesses.

#### Requirements

**FR-001.1** — The system shall generate a print-ready invoice for every completed sale.

**FR-001.2** — The invoice shall include:
- Shop name, address, phone number, and GSTIN (configurable in Settings)
- Invoice number (auto-incremented, persistent across sessions)
- Date and time of sale
- Line items with product name, quantity, unit price, and line total
- Subtotal, GST breakdown (CGST + SGST or IGST), and grand total
- Payment method used

**FR-001.3** — Invoice numbers shall follow the format: `[PREFIX]/[YEAR-MONTH]/[SEQUENCE]` (e.g., `INV/2026-04/0042`). The prefix shall be configurable.

**FR-001.4** — The system shall support two output modes:
- **Browser Print** (window.print with print-specific CSS)
- **PDF Download** (via browser's built-in PDF save or a client-side PDF library)

**FR-001.5** — A thermal receipt format (80mm width, condensed layout) shall be available as a toggle alongside the full A4 invoice format.

**FR-001.6** — The invoice template shall be previewable before printing.

**FR-001.7** — All generated invoices shall be stored locally in IndexedDB and synced to Supabase so they can be retrieved and reprinted.

#### Acceptance Criteria
- [ ] A completed sale shows a "Print Invoice" button
- [ ] Invoice renders correctly in both A4 and 80mm thermal layouts
- [ ] Invoice numbers never repeat or reset without explicit user action
- [ ] PDF output is clean and readable on mobile

---

### FEAT-002: Business Reports & Analytics Dashboard

**Priority:** P0 — Blocker  
**Effort Estimate:** Large (10–14 days)

#### Background
No buyer will purchase shop management software that cannot answer "How much did I sell today?" This is the most critical missing feature.

#### Requirements

**FR-002.1** — A dedicated "Reports" section shall be added to the navigation.

**FR-002.2** — The following reports shall be available:

| Report Name | Description |
|---|---|
| Daily Sales Summary | Total revenue, number of transactions, top products for a selected day |
| Date Range Sales Report | Filterable by any custom date range |
| Product Performance Report | Sales volume and revenue per product over a time period |
| Category Performance Report | Revenue breakdown by product category |
| Inventory Valuation Report | Current stock quantities × cost price = total inventory value |
| Low Stock Alert Report | All products below their defined reorder threshold |

**FR-002.3** — Each report shall be exportable as a CSV file.

**FR-002.4** — The main dashboard shall display the following KPI cards:
- Today's Revenue
- Today's Number of Transactions
- Total Products (Active)
- Low Stock Alerts Count (with link to detail)
- Monthly Revenue Trend (sparkline chart — last 30 days)

**FR-002.5** — All report data shall be computed from local IndexedDB to function offline. If online, reports shall optionally query Supabase for cross-device accuracy.

**FR-002.6** — Charts shall use a lightweight charting library (Recharts or Chart.js) consistent with the existing stack.

#### Acceptance Criteria
- [ ] All 6 reports render correctly with real data
- [ ] Date range picker works across month boundaries
- [ ] CSV export downloads a valid, importable file
- [ ] Dashboard KPI cards update in real time as sales are added

---

### FEAT-003: Role-Based User Access Control (RBAC)

**Priority:** P0 — Blocker  
**Effort Estimate:** Large (10–15 days)

#### Background
Any business with more than one staff member requires access control. Without it, a cashier can delete products or alter prices — an unacceptable risk for any business owner.

#### Requirements

**FR-003.1** — The system shall support at least three roles:

| Role | Permissions |
|---|---|
| **Owner** | Full access — all features, settings, user management |
| **Manager** | Sales, Stock updates, Reports; cannot manage users or change shop settings |
| **Cashier** | Sales only; cannot view reports, modify products, or access stock management |

**FR-003.2** — Roles shall be assigned per user in a "User Management" screen accessible only to the Owner role.

**FR-003.3** — Navigation menu items shall be conditionally rendered based on the logged-in user's role.

**FR-003.4** — API/service calls shall enforce role checks server-side in Supabase Row Level Security (RLS) policies. UI restrictions are supplementary, not the security boundary.

**FR-003.5** — The Owner account shall be established during the initial setup/onboarding flow.

**FR-003.6** — Each user shall have: name, email, role, and active/inactive status.

**FR-003.7** — An inactive user shall not be able to log in.

#### Acceptance Criteria
- [ ] A Cashier account cannot access the Products, Stock, or Reports pages
- [ ] An Owner can create, edit, and deactivate other user accounts
- [ ] Supabase RLS prevents data access even if a user manipulates the client

---

### FEAT-004: Customer Management (CRM Lite)

**Priority:** P1 — High  
**Effort Estimate:** Medium (6–9 days)

#### Background
Tracking repeat customers enables loyalty programs, credit sales, and targeted promotions — all common in Indian retail.

#### Requirements

**FR-004.1** — A "Customers" section shall be added to the navigation.

**FR-004.2** — Each customer record shall contain:
- Name (required)
- Phone number (required, used as unique identifier)
- Email (optional)
- Address (optional)
- Notes (free text, optional)
- Outstanding balance (for credit tracking)

**FR-004.3** — During the checkout/sales flow, the operator shall be able to search for and attach a customer to a sale.

**FR-004.4** — Each customer's profile page shall show their complete purchase history.

**FR-004.5** — The system shall support "Credit Sale" — a sale where the customer owes the amount. The outstanding balance shall update automatically.

**FR-004.6** — A "Record Payment" action shall allow the operator to mark a partial or full payment against a customer's outstanding balance.

**FR-004.7** — A "Customers with Outstanding Dues" report shall be available under the Reports section.

**FR-004.8** — All customer data shall follow the same offline-first sync pattern as products and sales.

#### Acceptance Criteria
- [ ] A customer can be created and attached to a sale in under 30 seconds
- [ ] Credit sale correctly increases outstanding balance
- [ ] Recording a payment correctly reduces outstanding balance and creates an audit log entry
- [ ] Customer purchase history is accurate and paginated

---

### FEAT-005: Onboarding & Shop Settings

**Priority:** P1 — High  
**Effort Estimate:** Small (3–4 days)

#### Background
The app currently has no first-run experience. New users face a blank state with no guidance. This increases churn and support costs.

#### Requirements

**FR-005.1** — On first launch (detected by empty database), the app shall show a multi-step onboarding wizard.

**FR-005.2** — Onboarding steps shall include:
1. **Welcome screen** — brief product introduction
2. **Shop Profile** — shop name, address, phone, GSTIN, currency
3. **Owner account creation** — name, email, password
4. **Add first product** (optional, skippable)

**FR-005.3** — A "Shop Settings" page shall be accessible from the navigation (Owner role only) with the following configurable fields:
- Shop name, address, phone, email, website
- GSTIN / Tax registration number
- Default GST rate (configurable per product as override)
- Invoice prefix
- Logo upload (stored as base64 or URL)
- Currency (default INR, future-proofed for multi-currency)

**FR-005.4** — All settings shall persist in IndexedDB and sync to Supabase.

#### Acceptance Criteria
- [ ] A brand-new install shows the onboarding wizard before any other screen
- [ ] Completing onboarding lands the user on the dashboard
- [ ] Shop name appears in the header/navbar after settings are saved

---

## 4. New Feature Specifications

---

### FEAT-006: Barcode / QR Code Scanner Support

**Priority:** P1 — High  
**Effort Estimate:** Medium (5–7 days)

#### Background
Retail shops with barcode scanners expect to use them for both adding stock and ringing up sales. This is a key feature for mid-to-large retailers.

#### Requirements

**FR-006.1** — Products shall have an optional "Barcode / SKU" field.

**FR-006.2** — On the Sales page, a barcode scan input (hidden text field, focused by default) shall intercept scanner keystrokes and add the matching product to the cart automatically.

**FR-006.3** — On the Stock page, scanning a barcode shall open the stock update form for that product pre-filled.

**FR-006.4** — On the Products page, scanning a barcode shall navigate to that product's edit form.

**FR-006.5** — If a scanned barcode is not found in the local database, the system shall show a "Product Not Found — Add New?" prompt.

**FR-006.6** — The system shall support standard USB HID barcode scanners (which act as keyboards) and optionally the device camera via a QR/barcode scanning library (e.g., `@zxing/library`).

#### Acceptance Criteria
- [ ] Scanning a known barcode on the Sales page adds the item to the cart within 200ms
- [ ] Scanning an unknown barcode shows the "not found" prompt
- [ ] Camera-based scanning works on mobile Chrome and Safari

---

### FEAT-007: Purchase Order & Supplier Management

**Priority:** P2 — Medium  
**Effort Estimate:** Large (10–14 days)

#### Background
Shops need to track what they buy (and from whom) to manage costs and reorder products. This is the buy-side complement to the sell-side sales flow.

#### Requirements

**FR-007.1** — A "Suppliers" section shall allow creating and managing supplier records (name, contact, address, notes).

**FR-007.2** — A "Purchase Orders" section shall allow creating a PO against a supplier, listing products and quantities ordered.

**FR-007.3** — PO statuses shall include: Draft, Sent, Partially Received, Received, Cancelled.

**FR-007.4** — When a PO is marked as "Received" (or partially received), the system shall automatically increment stock levels for the received products.

**FR-007.5** — A "Cost Price" field shall be added to each product. The Inventory Valuation Report (FEAT-002) shall use this field.

**FR-007.6** — A Gross Margin report shall calculate (Selling Price − Cost Price) / Selling Price per product.

#### Acceptance Criteria
- [ ] Creating a PO and marking it received correctly updates stock levels
- [ ] A PO cannot be received for quantities greater than ordered without a warning
- [ ] Gross margin report displays correct percentage values

---

### FEAT-008: Multi-Location / Multi-Outlet Support

**Priority:** P2 — Medium  
**Effort Estimate:** Large (14–20 days)

#### Background
Franchise and chain retailers need to manage multiple shops from a single account. This is a significant upsell opportunity and justifies a higher pricing tier.

#### Requirements

**FR-008.1** — An Owner account shall be able to create and manage multiple "Locations."

**FR-008.2** — Each location shall have its own stock levels. Product catalog shall be shared across locations (with per-location price override capability).

**FR-008.3** — Sales, stock updates, and reports shall be filterable by location.

**FR-008.4** — A user shall be assigned to one primary location; the Owner can access all locations.

**FR-008.5** — A "Stock Transfer" feature shall allow moving inventory between locations, with an audit trail.

**FR-008.6** — The dashboard shall show an "All Locations" aggregated view and a per-location view.

#### Acceptance Criteria
- [ ] Two locations can be created and managed independently
- [ ] A stock transfer from Location A to B decrements A and increments B atomically
- [ ] Reports correctly filter by and aggregate across locations

---

### FEAT-009: Expense Tracking

**Priority:** P2 — Medium  
**Effort Estimate:** Small-Medium (4–6 days)

#### Requirements

**FR-009.1** — An "Expenses" section shall allow logging business expenses with: date, amount, category (rent, utilities, salaries, supplies, etc.), description, and payment method.

**FR-009.2** — Expense categories shall be user-manageable (add/edit/delete).

**FR-009.3** — A "Profit & Loss Summary" report shall show: Total Revenue − COGS − Total Expenses = Net Profit for a selected period.

**FR-009.4** — Expenses shall follow the offline-first sync pattern.

#### Acceptance Criteria
- [ ] Expenses are saved offline and sync when online
- [ ] P&L report shows accurate figures matching independently calculated values

---

### FEAT-010: Loyalty Points & Discount Engine

**Priority:** P3 — Low  
**Effort Estimate:** Medium (5–8 days)

#### Requirements

**FR-010.1** — The system shall support a configurable points-per-rupee spend rate (e.g., 1 point per ₹10 spent).

**FR-010.2** — Points shall accrue to customer accounts (requires FEAT-004).

**FR-010.3** — During checkout, the operator shall be able to redeem points for a discount at a configurable redemption rate (e.g., 10 points = ₹1 discount).

**FR-010.4** — The discount engine shall also support:
- Percentage discount on cart total
- Fixed rupee discount on cart total
- Product-level promotional pricing (sale price with validity dates)
- Coupon codes (alphanumeric, single or multi-use)

#### Acceptance Criteria
- [ ] Points correctly accumulate and reduce upon redemption
- [ ] A coupon code marked as single-use cannot be applied twice
- [ ] Sale price overrides regular price only within the validity date range

---

## 5. Monetization & Packaging Recommendations

### Recommended Pricing Tiers

| Tier | Monthly Price | Key Features |
|---|---|---|
| **Starter** | ₹499/month | 1 user, 1 location, sales + stock + basic reports, invoices |
| **Growth** | ₹1,499/month | 5 users, 1 location, all reports, customers, barcode, expenses, RBAC |
| **Business** | ₹3,999/month | Unlimited users, 3 locations, purchase orders, loyalty, API access |
| **Enterprise** | Custom | Unlimited locations, white-label, dedicated support, custom integrations |

### Additional Revenue Opportunities
- **One-time setup fee** (₹2,000–₹5,000) for installation, data migration, and training
- **Annual plan discount** (2 months free) to improve cash flow predictability
- **Add-on: SMS notifications** for customer credit reminders (per-message billing)
- **Add-on: Accountant access** read-only portal for CA/accountant firm

---

## 6. Technical Debt & Architecture Improvements

---

### TECH-001: Data Backup & Restore UI

**Priority:** P1  
**Requirement:** Provide a Settings → Backup section where the user can:
- Export a full JSON backup of all local IndexedDB data
- Import a previously exported JSON backup (with conflict resolution options)
- View last sync time and manually trigger sync

---

### TECH-002: Sync Conflict Resolution

**Priority:** P1  
**Requirement:** When two devices modify the same record offline (e.g., two cashiers update stock independently), the sync engine must handle conflicts explicitly. Implement a "last-write-wins" strategy by default with a conflict log visible to the Owner.

---

### TECH-003: Audit Trail / Activity Log

**Priority:** P1  
**Requirement:** Every data-modifying action (sale created, product edited, stock updated, user login) shall be recorded in an `audit_log` table with: timestamp, user ID, action type, affected record ID, before/after values. Audit log shall be read-only and visible to Owner role only.

---

### TECH-004: Performance — Virtualized Lists

**Priority:** P2  
**Requirement:** Product lists, sales history, and stock tables must use virtualized rendering (e.g., `@tanstack/virtual`) to handle catalogs of 1,000+ products without performance degradation.

---

### TECH-005: Automated Testing Suite

**Priority:** P2  
**Requirement:** Implement unit tests for all service layer functions (`productService`, `salesService`, `stockService`, `categoryService`) using Vitest. Target minimum 80% coverage on services. Add Playwright E2E tests for the checkout flow and sync engine.

---

### TECH-006: Error Reporting & Monitoring

**Priority:** P2  
**Requirement:** Integrate a lightweight error monitoring tool (Sentry free tier recommended) to capture and report runtime errors from production installs. This is critical for maintaining enterprise clients who expect SLAs.

---

## 7. Acceptance Criteria Summary

### Release 2.0 (Minimum Viable Commercial Product)
All P0 features must be complete and passing acceptance criteria before any commercial sale:
- [ ] FEAT-001: Invoices & Receipts
- [ ] FEAT-002: Reports & Analytics
- [ ] FEAT-003: Role-Based Access Control
- [ ] FEAT-004: Customer Management
- [ ] FEAT-005: Onboarding & Settings
- [ ] TECH-001: Backup & Restore UI
- [ ] TECH-003: Audit Trail

### Release 2.1
- [ ] FEAT-006: Barcode Scanner
- [ ] FEAT-009: Expense Tracking
- [ ] TECH-002: Sync Conflict Resolution

### Release 2.2
- [ ] FEAT-007: Purchase Orders & Suppliers
- [ ] FEAT-008: Multi-Location Support
- [ ] FEAT-010: Loyalty & Discounts
- [ ] TECH-004: Virtualized Lists
- [ ] TECH-005: Automated Testing

---

*End of Document — PRD v2.0*  
*For questions, contact the product owner before sprint planning.*