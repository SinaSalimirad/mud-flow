# Mud Pits Management

## Source evidence

All ten DMR-SAVA-001–010 workbooks were inspected via their original OOXML cells. MudPits lists eight named tanks in C7:D14: Suction 1 (480 bbl), Suction 2 (480), Reserve 1 (210), Reserve 2 (140), Reserve 3 (140), Middle (480), Desander (210), Trip Tank (100). MudPits(2) C8:J15 records name, capacity, pit type, measured volume, mud weight and mud type; AA2 and AA3 specify PCF and bbl in every report. Pit role is operational rather than permanent: Suction 1 becomes Active in report 007 after being Reserve in reports 004–006.

Report 010 has measured volumes 267, 230, 15, 100, blank, 20, 106, blank bbl. MudPits(2) U23:U26 caches Active 267, Reserve 471, Not Mud 0 and Total 738 bbl. This is the known subtotal; the two blank readings are not confirmed empty. The 100 bbl solution in Reserve 2 has no recorded density. Source tonnage calculations approximate unit conversion and may replace blanks with zero. The module explicitly distinguishes missing data from zero.

## Model and lifecycle

A well has independent immutable configuration chains, each with 1–50 uniquely named ordered pit entries. The role enum is active, reserve, not-mud, unknown. Capacity is positive in bbl, measured volume is nullable and cannot exceed capacity, density is nullable positive PCF, fluid type is optional text. The database validates numeric ranges and foreign keys; shared validation also checks case-insensitive unique names per snapshot. A name is not a persistent physical tank identifier. Revision writes use a same-well predecessor, unique successor constraint and transaction locks (Project → Well → configuration). Archived parents block writes but not historical reads.

## Calculations

Shared engineering package calculates nominal capacity, total surface volume including all fluids, role volumes, free capacity, fill percentage and metric mass. Volume arithmetic uses integer thousandths of a barrel; no intermediate volume rounding. Fill = measured volume / nominal capacity × 100. Nominal free capacity = capacity − measured volume. Mass MT = bbl × 0.158987294928 m³/bbl × PCF × (0.45359237 / 0.3048³) / 1000. No operational maximum fill or safe ullage is inferred. Explicit zero volume contributes zero mass without requiring density.

Full surface/free-capacity totals remain unknown if a reading is missing; a known surface subtotal is separate. Active, reserve and not-mud totals are unknown if any potentially nonempty unclassified pit exists or a reading in that role is missing. Unknown-role volume is tracked separately. Total mass is unknown when any measured nonempty pit lacks density or any volume is missing. Surface inventory excludes downhole volume; it is not a mud accounting balance.

## API and UI

Base path /api/v1/wells/:wellId/mud-pits/configurations: paginated GET, GET /:configurationId, GET /:configurationId/calculations, POST and POST /:configurationId/revisions. UI routes /mud-pits and /wells/$wellId/mud-pits. History, create/revise sheet, pit editing, summary metrics, inventory table and individual fill graphics. Read-only archived access. Existing theme and dependencies retained.

## Seed and verification

Three snapshots for fictional DEMO-01: two source-inspired revisions with unresolved inputs and an independent complete fictional scenario. Deterministic IDs preserve existing snapshots; unavailable parents skipped. Migration 0010 and metadata manually authored; reconcile with Drizzle Kit, run lint/typecheck/build and migrate a disposable DB before use. No new tests requested. No Excel import, reporting-period linkage, tank strapping/calibration, safe working capacity, transfer ledger or whole-system mud balance is implemented. Mud volume accounting (MudPits(2) N7:O26) will need a separate Daily Mud Report module covering start, additions, losses and end volume, including wellbore volume.
