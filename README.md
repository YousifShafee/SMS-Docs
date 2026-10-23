# SMS – System Documentation

Diagrams and database documentation for the SMS scaffolding rental & sales system (WinForms client + SQL Server database).

## Diagrams

Read them in this order: the big picture first, then each business area, then the application internals, and the data model (ERDs) last.

### 1. Overview

#### 1a. System context

Users by role, SMS, and the outside systems it talks to

[![System context](diagrams/out/01a-system-context.svg)](diagrams/out/01a-system-context.svg)

#### 1b. Deployment & containers

Workstation client, SQL Server, Office/ACE, per-company setup

[![Deployment & containers](diagrams/out/01b-deployment.svg)](diagrams/out/01b-deployment.svg)

#### 1c. Components

Modules inside the client and how they reach the database

[![Components](diagrams/out/01c-components.svg)](diagrams/out/01c-components.svg)

### 2. Roles

#### 2a. Use cases – editing roles

What Super Admin, Admin, Warehouse and Sales can change

[![Use cases – editing roles](diagrams/out/02a-use-cases-edit.svg)](diagrams/out/02a-use-cases-edit.svg)

#### 2b. Use cases – view-only roles

What Sales, Secretary, Technical Manager, Engineer can see

[![Use cases – view-only roles](diagrams/out/02b-use-cases-view.svg)](diagrams/out/02b-use-cases-view.svg)

### 3. Sales & rental

#### 3a. Rental lifecycle

End-to-end business flow, by role

[![Rental lifecycle](diagrams/out/03a-activity-rental-lifecycle.svg)](diagrams/out/03a-activity-rental-lifecycle.svg)

#### 3b. Posted documents

Quotation, quotation order, summary rental, supplier invoice: what posting unlocks

[![Posted documents](diagrams/out/03b-state-posted-documents.svg)](diagrams/out/03b-state-posted-documents.svg)

#### 3c. Order status

New → Posted → Partially Delivered → Delivered → Closed

[![Order status](diagrams/out/03c-state-order.svg)](diagrams/out/03c-state-order.svg)

#### 3d. Project return & compensation

Return, return check, damage / repair compensation orders

[![Project return & compensation](diagrams/out/03d-seq-project-return.svg)](diagrams/out/03d-seq-project-return.svg)

#### 3e. Sales from rental & sales return

Customer buys rented items; customer returns bought items → credit note

[![Sales from rental & sales return](diagrams/out/03e-seq-sales-from-rental.svg)](diagrams/out/03e-seq-sales-from-rental.svg)

### 4. Billing

#### 4a. Invoice types

Which order / note type becomes which invoice type, the procedure, and how lines are priced

[![Invoice types](diagrams/out/04a-invoice-types.svg)](diagrams/out/04a-invoice-types.svg)

#### 4b. Rental invoicing

Preview → issue → print rental invoices

[![Rental invoicing](diagrams/out/04b-seq-rental-invoicing.svg)](diagrams/out/04b-seq-rental-invoicing.svg)

#### 4c. Monthly rental invoice

Order suspensions, which summaries / months are billed, the amount formula

[![Monthly rental invoice](diagrams/out/04c-activity-rental-invoice.svg)](diagrams/out/04c-activity-rental-invoice.svg)

#### 4d. Invoice status

New → Printed → Partially / Fully Collected

[![Invoice status](diagrams/out/04d-state-invoice.svg)](diagrams/out/04d-state-invoice.svg)

#### 4e. Payment note & advance payment status

Credit/debit notes and advance payment settlement

[![Payment note & advance payment status](diagrams/out/04e-state-payment-note.svg)](diagrams/out/04e-state-payment-note.svg)

### 5. Procurement

#### 5a. Procurement

Purchase order → receiving → supplier invoice → stock

[![Procurement](diagrams/out/05a-activity-procurement.svg)](diagrams/out/05a-activity-procurement.svg)

#### 5b. Purchase order status

New → Posted → partly / fully received → Closed (returned)

[![Purchase order status](diagrams/out/05b-state-purchase-order.svg)](diagrams/out/05b-state-purchase-order.svg)

### 6. Inventory

#### 6a. Inventory movement

Every stock movement type between locations

[![Inventory movement](diagrams/out/06a-inventory-movement.svg)](diagrams/out/06a-inventory-movement.svg)

#### 6b. Item availability

Availability planning by date range, and the stock check when saving a delivery

[![Item availability](diagrams/out/06b-activity-item-availability.svg)](diagrams/out/06b-activity-item-availability.svg)

#### 6c. Item costing

Landed cost, moving average, cost on delivery / return / modification, depreciation

[![Item costing](diagrams/out/06c-activity-item-costing.svg)](diagrams/out/06c-activity-item-costing.svg)

### 7. Application internals

#### 7a. Login

Login, password check, permissions and company settings

[![Login](diagrams/out/07a-seq-login.svg)](diagrams/out/07a-seq-login.svg)

#### 7b. Saving a screen

`DataChildForm.SaveData` write order and the triggers it fires

[![Saving a screen](diagrams/out/07b-seq-save-master-detail.svg)](diagrams/out/07b-seq-save-master-detail.svg)

#### 7c. Form framework

Base forms and how screens are hosted and saved

[![Form framework](diagrams/out/07c-class-forms.svg)](diagrams/out/07c-class-forms.svg)

#### 7d. Helpers & PDF generation

Session/helper classes and the per-company PDF template sets

[![Helpers & PDF generation](diagrams/out/07d-class-helpers-pdf.svg)](diagrams/out/07d-class-helpers-pdf.svg)

### 8. Data model (ERDs)

#### 8a. ERD – Master data

Customers, projects, items, price lists, suppliers

[![ERD – Master data](diagrams/out/08a-erd-master-data.svg)](diagrams/out/08a-erd-master-data.svg)

#### 8b. ERD – Sales & rental

Quotations, summaries, orders, deliveries, returns

[![ERD – Sales & rental](diagrams/out/08b-erd-sales-rental.svg)](diagrams/out/08b-erd-sales-rental.svg)

#### 8c. ERD – Billing

Invoices, collections, payment notes, advance payments

[![ERD – Billing](diagrams/out/08c-erd-billing.svg)](diagrams/out/08c-erd-billing.svg)

#### 8d. ERD – Procurement

Purchase orders, receiving, returns, supplier invoices

[![ERD – Procurement](diagrams/out/08d-erd-procurement.svg)](diagrams/out/08d-erd-procurement.svg)

#### 8e. ERD – Inventory

Warehouses, stock, item movement, item modification

[![ERD – Inventory](diagrams/out/08e-erd-inventory.svg)](diagrams/out/08e-erd-inventory.svg)

#### 8f. ERD – Security & system

Users, roles, permissions, lookups, audit

[![ERD – Security & system](diagrams/out/08f-erd-security-system.svg)](diagrams/out/08f-erd-security-system.svg)

The ERDs show keys and the main business columns only; the full column list is in the database documentation (below).

## Database documentation

[`database/View/index.html`](database/View/index.html) is an offline page (open it in any browser – no server or internet needed) covering all 59 tables, 24 views, 122 functions, 48 stored procedures, 64 triggers and 3 table types.

**Categories.** The sidebar groups the objects into 39 categories under the same business areas as the diagrams: Foundation (security, configuration, numbering), Master data, Sales & rental, Billing, Procurement, Inventory, Audit trail (the audit log itself, then the audit triggers split by the business area of the table they audit), Screens & output, and Maintenance. One object can sit in several categories – `Order`, for example, appears in orders, invoicing and sales from rental. *All objects* lists everything by type.

**Two views**, switched with the buttons at the top right (the choice is remembered; add `?mode=full` to a link to open it in full view):

| View | What each object shows |
|---|---|
| **Overview** | An ERD-style diagram: one box per object in lanes (procedures & functions → views → tables → triggers), joined by lines for foreign keys, writes, reads / calls and trigger-on-table. Each box shows the name, a one-line note and the essentials: a table's key and main columns (the same columns as the ERDs, FK lines start at the column), a function's parameters and return, a procedure's parameters and the tables it writes, a trigger's table, events and whether it audits or moves stock. Tables from other categories are dashed. Hover a box to highlight its lines. The *All objects* pages keep a plain list (name, note, essentials) instead of a diagram |
| **Full** | Every column (SQL Server type, null, PK / FK / unique / identity, default), parameters, references and *referenced by*, triggers, *uses* / *used by*, *writes* / *written by*, its categories, and the original T-SQL with every object name linked |

Every name is a link, and each object and category has its own address you can share (for example `index.html#/o/Order` or `index.html#/c/invoicing`). The search box matches object names, notes, column names and parameter names.

## Things worth knowing when reading the diagrams

- **Lookups:** most `…Status` and `…Type` columns store a `ClassifierValueRefID` for a `ClassifierType` (for example ClassifierType 1 = order status). There is no foreign key; the C# enums in `PublicClass.cs` must match these values.
- **Business logic is split** between the forms (e.g. order status changes) and the database (48 stored procedures, 64 triggers). Every business table has an audit trigger that writes to `AuditTable`.
- **Stock is posted at different moments:** deliveries and returns move stock as soon as they are saved, but purchased goods only enter the warehouse when the supplier invoice is posted.
- **Undo procedures with no screen:** `UnPostSupplierInvoice`, `DeleteSalesFromRentalOrder`, `DeleteSalesReturn` and `DeleteDamageCompensationOrder` exist in the database, but no form calls them.
- **Per-company settings** come from the `DefaultValue` table: `Company` (TMS, SKALA, FP, RiyadhScaffolding) only selects the PDF template set; `VATApplied` and `MainCurrency` control VAT and currency.
