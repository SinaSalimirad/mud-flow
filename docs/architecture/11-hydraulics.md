# Hydraulics preview

## Evidence from the original reports

All ten supplied DMR-SAVA workbooks have a DMR hydraulic calculation block and Hyd Calc. report. GData defines GPM (US gal/min), PCF, psi and metres. DMR O402:O405 computes separate pipe and annular power-law indices and consistency. DMR T411/X411/AB411/AE411/AH411 calculate velocity, apparent viscosity, generalized Reynolds number, friction factor and pipe loss. DMR T429/X429/AB429/AE429/AH429 use analogous annular correlations. DMR AH399/AH400 calculate conventional/PDC nozzle loss; AH403/AH404 calculate bit horsepower and intensity; AH406 computes ECD from annular loss and TVD. Hyd Calc. rows 21–39 break down annulus, nozzles, downhole tools and pipe losses and show virtual/actual columns.

DMR-007/008/009 display 176/352/297 GPM and 440/1460/1062 psi recorded SPP. DMR-009 Hyd Calc. Q21 is 137.7 psi virtual annular DP-in-casing loss and Q38 is 559.9 psi pipe loss. TFA is missing, causing #DIV/0! in bit loss, actual annular loss and ECD. DMR AH394 calculates a residual from SPP minus pipe and bit loss; that residual is not an independent annular friction measurement. Source formula helpers J302/J304 are rounded; E302:E305 can independently pick the last nonzero reading across samples, which can mix measurements. No full-field equivalence is claimed.

## Inputs and lifecycle

A preview selects one immutable drill-string configuration, pump configuration and one sample position in a mud-property configuration, all scoped to the same well. Geometry uses the current actual wellbore intervals, not planned WBG or historical geometry. A read-only repeatable-read transaction provides a coherent view; 500 intervals maximum, with explicit rejection rather than truncation. No new database table or migration. POST is used for a structured calculation request, not persistence. Archived wells are readable. The output echoes selection, revision labels, sample date/time, geometry count and computation time. Re-running after geometry changes can yield different results; the Daily Mud Report must freeze inputs for historical reproducibility. TVD is explicitly provided for the assembly bottom and must share the MD datum, be positive and no greater than assembled MD. Do not equate sample depth, bit depth, planned TD or TVD without confirmation.

## Model and deliberate differences

Reuse calculateDrillString, calculateAnnularVolume, calculatePumpConfiguration and calculateSample. Pipe and annular segments are derived from string component lengths and nested actual geometry boundaries. No assumption of nominal clearance or uniform geometry for unmodeled tools. Positive-length bit/motor bodies without uniform flow geometry remain unresolved. Pipe path uses ID; annulus uses effective bore and OD. A bit is a terminal nozzle boundary in the idealized demo, not a separate zero-length physical body.

Use source empirical field-unit correlations, without rounding intermediate helper cells. With Q in GPM, dimensions in inches and lengths converted to ft:

- n_p = 3.32 log10(R600/R300); K_p = 5.11 R300 / 511^n_p.
- n_a = 0.657 log10(R100/R3); K_a = 5.11 R100 / 170.2^n_a.
- V = 24.48 Q / (D^2 - d^2), ft/min (d=0 in pipe).
- Effective viscosity, Reynolds and Fanning friction factor follow DMR X411/X429, AB411/AB429, AE411/AE429. Density conversion uses exact US gallon volume. For valid fits require positive increasing dial readings and 0 < n <= 1. K uses the workbook field convention, not a separately validated SI fit. For Re < 2100 use laminar factors 16/Re (pipe) and 24/Re (annulus); Re > 4100 uses workbook turbulent correlation. The transitional band 2100–4100 has no pressure estimate rather than silently switching at 2100 as the source does. These are source thresholds, not universal non-Newtonian transition criteria.
- Loss = f V² MW_ppg L_ft / (92916 gap_in). Pipe gap is ID, annular gap is bore minus OD. User-selectable source PDC or conventional nozzle pressure correlation; unknown model/TFA stays unknown. Nozzle velocity uses exact area conversion from Q/TFA. HHP = Q deltaP_bit/1714, HSI = HHP/bit projected area. Nozzle and friction correlations are nominal and not calibrated.
- Total modeled loss = pipe + annulus + bit + recorded tool loss + explicitly entered surface loss. No missing contribution silently becomes zero. Recorded SPP and recorded-minus-modeled difference remain separate. A nonzero surface/tool loss at zero flow suppresses the modeled total. ECD at assembly bottom = MW_pcf + annular_loss_psi * 144 / TVD_ft, with zero surface backpressure and consistent datum assumed. This is friction-only ECD, not a managed-pressure drilling model.

The model assumes steady, single-phase, concentric uniform flow and constant fluid properties. No eccentricity, tool joint effects, roughness, temperature/pressure dependence, cuttings loading, slip/transport efficiency, shoe-specific ECD, pump curves, surge/swab or operating limits. Hole cleaning and pressure window safety are not evaluated. This is a preliminary source-derived screening model, not an operational recommendation, and must be independently validated against trusted hydraulic software and field data.

## API and UI

POST /api/v1/wells/:wellId/hydraulics/preview. Shared request and response schemas, no write. UI /hydraulics and /wells/$wellId/hydraulics. Paginated revision pickers, sample selection, TVD and surface loss input, bit correlation, explicit calculate action, result provenance, pressure breakdown, segment tables, diagnostics, flow regime, rheology, bit hydraulics and bottom ECD. No frontend engineering recomputation. Read-only archived access is a current-geometry preview, not historical results.

## Development seed and verification

Add independent deterministic fixtures for DEMO-01: Demo idealized hydraulic string and Demo hydraulic low-flow scenario, preserving existing records. Choose the former, latter, Demo WBM laboratory samples sample 3, PDC, 0 psi surface loss and a verified TVD (a fictional value may be used for UI exploration only). Nominal flow is approximately 20.93 GPM, no recorded SPP. Existing motor/bit revision and unknown pump state exercise incomplete results. No historical field record is imported. No migration needed for this module; earlier pending migrations still need review.

No automated tests added as requested. Verify lint/typecheck/build, run seed, inspect browser and cross-check engineering outputs before operational use. The earlier merged modules were not runtime-verified. 
