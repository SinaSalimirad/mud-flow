# Product & Inventory

## Source and integration

This supersedes the earlier unmerged offline inventory bundle. The ten DMR-SAVA workbooks have PList B6:I33 with 28 products, 25 known package definitions, three without explicit units, and blank product prices. Chem Inv. F/G/H/I/J/K/L/M/N/O/P represent opening, signed receipts, daily use, section use, monthly receipt/use, cumulative receipt/use, cumulative returns, closing and daily cost. The source handles signed receipts as returns; this module uses separate positive backload. Report 009 Barite opening 125, used 17 and closing 108 packages (1.5 MT per package = 25.5 MT). Price is not known. No field records are imported.

## Ledger

Well-scoped immutable product definitions with a unique code, optional quantity/unit or dimensions, SG and origin. Each movement belongs to a product and well and optionally a planned WBG section. The section FK is composite (well_id, section_id), enforced using a unique (well_id, id) constraint on the planned sections table. No actual section dates are inferred from overlapping physical geometry. Select the program section explicitly at entry; missing assignments are unassigned, not silently mapped to a section. Snapshot label preserves diameter and TD at entry. Analytics group by stable section ID; selector labels reflect the current plan. Referenced program sections cannot be deleted while used in the ledger. An edited planned section still represents the same reporting identity; actual operational section identity is a future extension.

Quantities are package counts to three decimals. The ledger appends dates in nondecreasing order per product. Multiple movements for the same product and date have sequential numbers; split consumption across sections without duplicating receipts or returns. Initial stock supplied only for the first movement; subsequent opening stock is derived from the latest closing stock. A shared Project/Well lifecycle lock does not serialize inventory: an exclusive product row lock does. Expected previous movement ID rejects stale submissions and retries after a successful insert. Direct SQL writes must respect service invariants. Unique date/sequence and stock checks protect persistence. No backdated edits or deletion/reconciliation yet.

Final = opening + received - used - backload. Closing is derived. Monetary quantities use scaled integers per movement and exact SQL numeric for analytics. Unknown prices remain null; currencies are grouped and not converted. Package size is immutable; a changed package requires a distinct code.

## Analytics

GET /api/v1/wells/:wellId/inventory/analytics?scope=monthly&month=2026-08
GET /api/v1/wells/:wellId/inventory/analytics?scope=section&section_id=UUID
GET /api/v1/wells/:wellId/inventory/analytics?scope=section&section_id=unassigned
GET /api/v1/wells/:wellId/inventory/analytics?scope=total
GET /api/v1/wells/:wellId/inventory/analytics?scope=period&from=2026-07-31&to=2026-08-02

Calendar month and inclusive range use report dates; total uses all recorded movements for the selected well. Section filter spans all recorded dates for that section. SQL SUM and GROUP BY aggregate per product before pagination. Summary counts and costs cover the full matching scope, not the current page; repeatable-read transaction keeps multiple queries consistent. Received, used, backload and unassigned used are exact decimal strings; net quantity used = packages used × package quantity, null for unknown or dimensional packaging. No mixed-unit aggregate. Costs grouped per product and currency plus scope-wide known subtotals and unpriced-use counts. Missing dates do not prove zero activity. Unassigned use contributes to monthly/total/period and is separately filterable, never included in an assigned section's total. No persisted monthly/section/cumulative counters to drift.

The existing /products, /movements and /costs endpoints are included. UI /inventory and /wells/$wellId/inventory have Stock & catalog and Consumption analytics tabs, section selector from programApi, same-day ordering, pagination and archived read-only access. No external dependencies.

## Seed and verification

28 source-inspired product definitions with synthetic codes; four fictional Barite movements (July 31: 110 + 15 = 125, August 1: use 10 in 12.25 section and 7 in 8.5 section, August 2: unassigned use 2 and backload 1). Sections chosen only if matching DEMO-01 plan records exist. July used 0; August and total used 19 packages = 28.5 MT; first section 10, second 7, unassigned 2. Latest stock 105. Known cost 1000 USD and 180 EUR; seven packages have unknown cost. Repeated seed does not append to existing product ledgers.

Migration 0012 and metadata manually authored from current snapshot; reconcile with Drizzle Kit and execute against disposable development database before use. Build, lint, semantic typecheck, actual migrations, seed and browser are unverified without Bun/dependencies/PostgreSQL. No tests added per owner request. Remaining: physical asset identity and reconciliation, daily report linkage, company catalog, warehouse transfer, currency valuation, export, and actual operational section tracking.
