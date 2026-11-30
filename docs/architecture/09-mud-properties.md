# Mud Properties

## Source evidence

The ten DMR-SAVA-001–010 workbooks contain the same sample layout in DMR rows 19–48: sample 1 L:P, sample 2 Q:U, sample 3 V:Z. MudP WBM and MudP OBM are daily-property summary sheets linked to DMR. Solid Ana and Solid Ana OBM are separate solids-analysis sheets with assumptions and salt tables.

Reports 001, 003–006 have a brine sample with MW 75 PCF, funnel 27 s/qt and chlorides 188000 mg/L; report 002 lacks those readings. Reports 007–010 have three dated-by-report samples (actual workbook report date formulas can be #VALUE!, so no automatic date import). DMR-009 has 17:00, 21:00 and 24:00 readings; MW 130 PCF for all, 600/300 RPM 82/48, 75/44 and 81/47. Rows 29/30 cache PV 34/31/34 and YP 14/13/13. DMR!L29 uses L26-O26, L30 clamps negative YP to zero. API fluid loss 4.6/4.6/4.3 mL/30 min, water 63 vol %, reported solids 37 vol %, oil blank. Row 36 computes solids by difference and rows 43/47 contain salt-analysis outputs, not independent measurements. DMR-010 and 001 include P.CH in the flowline temperature cell; it is preserved as a note, not a numeric temperature.

## Model

A well owns immutable sample-set configuration chains. Each version has 1–50 uniquely labeled samples, individual local calendar date/time (optional time, 24:00 explicitly means end of that date), source, fluid type WBM/OBM/brine/other, fluid name, depth/TVD, temperatures, density, funnel, six dial readings, gels, API and reported HTHP fluid loss/pressure/temperature, cake thickness, reported retort phases, sand, MBT, pH, alkalinity, chlorides, hardness/calcium, reported NaCl/KCl/CaCl2 concentrations, glycol, electrical stability, lime and remarks. Some fields support OBM or future samples rather than claiming actual readings in these ten reports. Fixed field units match source convention where established: PCF, °F, m, s/qt, cP, lb/100ft², mL/30 min, psi, 1/32 in, vol %, wt %, mg/L and lb/bbl. Hardness is stored as reported; analytical basis is not inferred. HTHP volume must be entered as the reported result rather than raw filtrate requiring area correction. No automatic import or unit conversion from arbitrary units.

Validation and SQL enforce numeric bounds; raw readings may be incomplete or inconsistent, and missing values stay null. Explicit date is required; the date/time are local calendar labels, not assumed UTC timestamps. TVD <= MD assumes a common datum. Samples are positional within a snapshot, not independently identified physical specimens. Revisions preserve history and lock Project → Well → configuration; archived parents block writes. Daily report IDs are not yet modeled.

## Engineering calculations

The API computes PV = R600 - R300, YP = 2 R300 - R600, apparent viscosity = R600 / 2 for standard viscometer readings. Missing R600/R300 yields null PV/YP. Unlike the Excel clamp, negative calculated results remain visible with warnings. AV is a conventional extension beyond the displayed source formulas. Normalize oil and water ratio only if both are known and sum positive. Report oil + water + solids sum when all three are supplied; non-100 sum is a diagnostic rather than a rejection because phase basis and glycol may differ. No salt correction, HGS/LGS, barite balance, rheology model fit, ECD or hydraulics is inferred. Reported NaCl/KCl/CaCl2 and retort solids are input values with the source-derived nature disclosed; no salt tables are copied into runtime.

## API and UI

/api/v1/wells/:wellId/mud-properties/configurations: paginated list, detail, calculations, create and successor revision. /mud-properties active well and /wells/$wellId/mud-properties fixed well. Sample-set history, grouped lab form, six-speed bar visualization, PV/YP/AV and retort results, side-by-side comparison table, archived read-only mode. Existing UI theme and dependencies retained.

## Verification and limits

Three additive snapshots for DEMO-01, two revisions of illustrative WBM samples and one independent fictional OBM/brine scenario. Seed dates and corrections are fictional; no operational records imported. Migration 0011 and metadata manually authored; reconcile with Drizzle Kit before migration. No new tests requested. Runtime, build, typecheck, lint and browser checks not yet verified. Daily report linkage, laboratory method metadata, fluid-specific analytical workflows, calibration, salt-corrected solids and permanent sample identity remain future work.
