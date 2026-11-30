# Mud Pumps

## Source observations

All ten supplied DMR-SAVA-001–010 workbooks contain a PEquip worksheet. Rows 7–9 list three FH 1500 triplex pumps, stroke 12 in, efficiency 95%, and liners 6, 6 and 6.5 in. Cached output is 4.19, 4.19 and 4.91 gal/stroke. DMR!BP37:BP39 uses swept cylinder volume and efficiency, with three cylinders for triplex and a simplified two-cylinder branch otherwise. DMR!AP10/AP12/AP14 records SPM, DMR!BP41 sums outputs × SPM, and DMR!AP16 records SPP. DMR-SAVA-009 has SPM 36, 35 and blank, cached total 297.49 GPM and recorded SPP 1062 psi. Blanks in the workbook are not proof that a pump was stopped.

## Data model and lifecycle

A well has independent immutable pump configuration chains. Each revision stores an ordered set of 1–50 pumps with model, label, type, stroke and liner dimensions, optional rod diameter, volumetric efficiency, explicit running/stopped/unknown status, SPM, optional measured output and optional configuration-level recorded SPP. Pump labels must be unique case-insensitively within the validated input. A revision references its predecessor in the same well; a unique predecessor and row lock prevent concurrent successor creation. Multi-row writes are transactional. Project → Well → configuration locking blocks archived parents. Historical reads remain available. No generic edit or delete endpoint is provided.

Derived values are not stored. The shared engineering package computes results once on the API side and the UI displays those results.

## Engineering assumptions

Use US gallons (231 in³ per gallon, 3.785411784 litres per gallon, 42 gallons per petroleum barrel). Let A = π × liner diameter² / 4, R = π × rod diameter² / 4, L = stroke length in inches and η = efficiency percent / 100.

- Conventional single-acting triplex: theoretical gal/stroke = 3 × A × L / 231.
- Conventional double-acting duplex: theoretical gal/stroke = 2 × (2A − R) × L / 231. Unlike the workbook's simplified branch, rod geometry is required; this is a model assumption that must be confirmed for real equipment.
- Estimated output = theoretical × η. Measured gal/stroke overrides the estimate directly, without applying efficiency twice.
- Running flow = effective output × SPM; stopped requires explicit zero SPM and contributes zero flow; unknown requires null SPM. A running duplex with neither rod size nor measured output is unresolved.
- Total flow is null if any pump flow is unresolved; modeled subtotal is separate. Intermediate values are not rounded. Display rounding can cause small differences from cached spreadsheet totals.
- SPP is recorded, not calculated. Nominal output is not a pump rating, pressure prediction, operating recommendation or substitute for manufacturer performance data.

## API and UI

Base path: /api/v1/wells/:wellId/pumps/configurations. GET list (paginated), GET /:configurationId, GET /:configurationId/calculations, POST create, POST /:configurationId/revisions. Shared validation schemas cover inputs, results and params. Revision detail includes successor_id.

Web: /pumps uses the verified selected well; /wells/$wellId/pumps opens a fixed well including archived history. UI includes configuration history, create/revise sheet, multiple pump rows, dimensions, efficiency, SPM and state, optional measured output, totals in GPM/L/min/bbl/min, recorded SPP, per-pump results and read-only archived records. Theme and dependencies are unchanged.

## Development seed and verification

The additive seed creates two triplex revisions (unknown operation then a fictional two-running/one-stopped scenario), and an independent duplex configuration with calculated and measured outputs. Deterministic IDs preserve existing snapshots and archived parents are skipped. DEMO-01 is fictional and does not import the reports.

Migration 0008 and its journal/snapshot are manually authored because the connector environment does not have Bun/Drizzle Kit/PostgreSQL. Reconcile metadata with the actual toolchain, run format/lint/typecheck/build and migrate a disposable development database before using these changes. Existing migration files are not modified. No new tests at the owner's request. Hydraulics, annular velocity using actual string/bore geometry, daily-report associations, pump rating curves, and historical Excel import remain separate future work.
