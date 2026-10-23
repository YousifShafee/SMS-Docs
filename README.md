# SMS – System Documentation

Diagrams and database documentation for the SMS scaffolding rental & sales system (WinForms client + SQL Server database).

## Diagrams

Read them in this order: the big picture first, then each business area, then the application internals, and the data model (ERDs) last.

### 1. Overview

| # | Diagram | What it shows |
|---|---------|---------------|
| 1a | [System context](diagrams/out/01a-system-context.svg) | Users by role, SMS, and the outside systems it talks to |
| 1b | [Deployment & containers](diagrams/out/01b-deployment.svg) | Workstation client, SQL Server, Office/ACE, per-company setup |
| 1c | [Components](diagrams/out/01c-components.svg) | Modules inside the client and how they reach the database |

### 2. Roles

| # | Diagram | What it shows |
|---|---------|---------------|
| 2a | [Use cases – editing roles](diagrams/out/02a-use-cases-edit.svg) | What Super Admin, Admin, Warehouse and Sales can change |
| 2b | [Use cases – view-only roles](diagrams/out/02b-use-cases-view.svg) | What Sales, Secretary, Technical Manager, Engineer can see |

### 3. Sales & rental

| # | Diagram | What it shows |
|---|---------|---------------|
| 3a | [Rental lifecycle](diagrams/out/03a-activity-rental-lifecycle.svg) | End-to-end business flow, by role |
| 3b | [Posted documents](diagrams/out/03b-state-posted-documents.svg) | Quotation, quotation order, summary rental, supplier invoice: what posting unlocks |
| 3c | [Order status](diagrams/out/03c-state-order.svg) | New → Posted → Partially Delivered → Delivered → Closed |
| 3d | [Project return & compensation](diagrams/out/03d-seq-project-return.svg) | Return, return check, damage / repair compensation orders |
| 3e | [Sales from rental & sales return](diagrams/out/03e-seq-sales-from-rental.svg) | Customer buys rented items; customer returns bought items → credit note |

### 4. Billing

| # | Diagram | What it shows |
|---|---------|---------------|
| 4a | [Invoice types](diagrams/out/04a-invoice-types.svg) | Which order / note type becomes which invoice type, the procedure, and how lines are priced |
| 4b | [Rental invoicing](diagrams/out/04b-seq-rental-invoicing.svg) | Preview → issue → print rental invoices |
| 4c | [Monthly rental invoice](diagrams/out/04c-activity-rental-invoice.svg) | Order suspensions, which summaries / months are billed, the amount formula |
| 4d | [Invoice status](diagrams/out/04d-state-invoice.svg) | New → Printed → Partially / Fully Collected |
| 4e | [Payment note & advance payment status](diagrams/out/04e-state-payment-note.svg) | Credit/debit notes and advance payment settlement |

### 5. Procurement

| # | Diagram | What it shows |
|---|---------|---------------|
| 5a | [Procurement](diagrams/out/05a-activity-procurement.svg) | Purchase order → receiving → supplier invoice → stock |
| 5b | [Purchase order status](diagrams/out/05b-state-purchase-order.svg) | New → Posted → partly / fully received → Closed (returned) |

### 6. Inventory

| # | Diagram | What it shows |
|---|---------|---------------|
| 6a | [Inventory movement](diagrams/out/06a-inventory-movement.svg) | Every stock movement type between locations |
| 6b | [Item availability](diagrams/out/06b-activity-item-availability.svg) | Availability planning by date range, and the stock check when saving a delivery |
| 6c | [Item costing](diagrams/out/06c-activity-item-costing.svg) | Landed cost, moving average, cost on delivery / return / modification, depreciation |

### 7. Application internals

| # | Diagram | What it shows |
|---|---------|---------------|
| 7a | [Login](diagrams/out/07a-seq-login.svg) | Login, password check, permissions and company settings |
| 7b | [Saving a screen](diagrams/out/07b-seq-save-master-detail.svg) | `DataChildForm.SaveData` write order and the triggers it fires |
| 7c | [Form framework](diagrams/out/07c-class-forms.svg) | Base forms and how screens are hosted and saved |
| 7d | [Helpers & PDF generation](diagrams/out/07d-class-helpers-pdf.svg) | Session/helper classes and the per-company PDF template sets |

### 8. Data model (ERDs)

| # | Diagram | What it shows |
|---|---------|---------------|
| 8a | [ERD – Master data](diagrams/out/08a-erd-master-data.svg) | Customers, projects, items, price lists, suppliers |
| 8b | [ERD – Sales & rental](diagrams/out/08b-erd-sales-rental.svg) | Quotations, summaries, orders, deliveries, returns |
| 8c | [ERD – Billing](diagrams/out/08c-erd-billing.svg) | Invoices, collections, payment notes, advance payments |
| 8d | [ERD – Procurement](diagrams/out/08d-erd-procurement.svg) | Purchase orders, receiving, returns, supplier invoices |
| 8e | [ERD – Inventory](diagrams/out/08e-erd-inventory.svg) | Warehouses, stock, item movement, item modification |
| 8f | [ERD – Security & system](diagrams/out/08f-erd-security-system.svg) | Users, roles, permissions, lookups, audit |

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
