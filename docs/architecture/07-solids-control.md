# Solids Control Equipment

## Source evidence

All ten supplied DMR-SAVA-001–010 workbooks contain the SCE sheet. B4:I4 labels Row, Type, No., Manufactured by, Screen Size and Model. Rows 7–9 contain three Swaco shakers, numbered 1–3, with no model recorded. G7:G9 contains 170/170/170/170 in reports 001–006, 120/120/120/120 in 007–009, and 140/140/140/140, 170/170/170/170, 120/120/120/120 respectively in 010. Rows 10–16 are unused equipment slots. No API-versus-mesh basis is established by these values.

DMR rows 33–44 display SOLIDS CONTROL EQUIPMENT, Model or Size, Usage, hr and Cum hr. In report 009 AP35/AP36 calculate AO35/AO36 plus the respective previous cumulative values I203/I204. In report 010 AO36/AO37 contain 4.5 h and AP36/AP37 cache 28.5 h. Many daily usage cells are empty and cumulative formulas cache zero; empty inputs do not prove that a device was idle. The UI preserves recorded screen designation text without assigning micron cut points.

## Model

A well has immutable configuration chains with ordered equipment entries. One revision contains 1–50 items. A label identifies the equipment within that snapshot; the array order is not a permanent physical asset identifier. Shared validation checks unique names (case-insensitive), nonblank labels, optional model/manufacturer, type, screen basis, usage, daily hours between 0 and 24 and nonnegative previous cumulative hours. The seven equipment types extend the source's shaker example to other solids control equipment; no actual desander, desilter, centrifuge or mud cleaner is claimed to occur in these ten reports.

New revisions contain full replacement snapshots. Same-well predecessor foreign key and unique successor plus row locking enforce linear history. Parent Project/Well archive guards reject writes but allow historical reads. Derived totals are calculated on demand in packages/engineering, not stored. No API deletes or edits old snapshots.

## Usage calculation

Cumulative hours = previous cumulative hours + current hours used, only when both inputs are known. Inputs are represented in hundredths of hours. A revision may correct the same reporting period, so it never automatically adds hours from the preceding revision. Total equipment-hours sums devices; it is not rig elapsed time and can exceed 24. Unknown hours invalidate the full total, with a separate known subtotal. This is not a screen inventory or solids-removal efficiency calculation. API designation and mesh are distinct; the default is unknown, and no conversion is performed.

## API and UI

Base path /api/v1/wells/:wellId/solids-control/configurations: GET paginated list, GET /:configurationId, GET /:configurationId/calculations, POST create, POST /:configurationId/revisions. UI at /solids-control for the active well and /wells/$wellId/solids-control for an explicit well, including archived history. Equipment editor, usage table, per-item cards, totals, and history are integrated with the existing theme.

## Seed and limitations

Three fictional snapshots for DEMO-01: an initial shaker setup, a revision with changed screens and partial daily usage, and a separate complete mixed-equipment example. Deterministic IDs prevent overwrites on repeated seeding. Archive guards skip unavailable parents. These are development fixtures, not imports of operational data.

Migration 0009 and its journal/snapshot are manually authored; reconcile with Drizzle Kit and verify migration execution on a disposable database. No new tests as requested. Daily report linkage, reporting-period identity, permanent equipment IDs and screen consumption/inventory are future work. Solids analysis (retort/LGS/HGS), removal efficiency and equipment performance models are separate future modules and must not be inferred from these inputs.
