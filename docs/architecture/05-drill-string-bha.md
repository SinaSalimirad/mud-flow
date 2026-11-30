# Drill String & BHA

## Source and scope

The BHA worksheet of the supplied daily mud reports contains an ordered string of tools, length (m), OD and ID (in), calculated displacement/capacity columns, bit details, nozzles, known TFA and downhole-tool pressure loss. DMR-SAVA-009 records drill pipe, HWDP and a whipstock; the whipstock has no recorded ID. The sheet calculates the first component's residual length from a reference depth and other lengths. These observations inform the input contract, not an endorsement of the spreadsheet's hydraulic calculations.

The implementation stores immutable input revisions, calculates nominal engineering volumes in a shared workspace package, and exposes a configuration editor and historical viewer. Excel import and Daily Mud Report references remain separate future work.

## Data model

- A well may have multiple independent configuration chains. A chain starts with revision 1 and no predecessor.
- Creating a revision takes the complete replacement configuration; the predecessor and all its children remain unchanged. Only a tip with no successor can be revised.
- The unique predecessor constraint and same-well composite foreign key prevent branching and cross-well links. Revision numbers are allocated by the service while holding the predecessor lock.
- Component order is surface-to-bottom. Positions are assigned by the server from the input array. BHA membership is explicit; the spreadsheet's row-based convention is not treated as a universal engineering rule.
- One first component may use remainder length. Its stored length is null, and a reference length is required; the fixed component total cannot exceed the reference length.
- Fixed lengths may be zero. Unknown diameters are null; an explicitly zero inside diameter denotes a solid geometry, not an unknown value. The uniform-tubular mode requires both diameters, and ID must be less than OD. Unmodeled tools must not receive cylindrical volume estimates automatically.
- Length uses metres to two decimal places; diameters use inches to six decimal places. Importing higher-precision source values requires an explicit precision policy. Nozzle size is expressed explicitly in 1/32 inch and grouped by size. This convention must be confirmed for any Excel import. Known TFA is a separate optional input (in²). Downhole pressure loss (psi) is a recorded input, not a calculated result.
- Request limits (200 components, 256 nozzle-size groups and 100 nozzles per group) are initial application bounds, not engineering standards.

## API

All paths start with /api/v1/wells/:wellId/drill-string/configurations.

| Method | Suffix | Behavior |
| --- | --- | --- |
| GET | / | Paginated snapshot history, newest first |
| GET | /:configurationId | Snapshot with ordered components, optional bit/nozzles and successor_id |
| GET | /:configurationId/calculations | Snapshot-only nominal volume and TFA results |
| GET | /:configurationId/annular-preview | Preview using current actual wellbore geometry |
| POST | / | Create revision 1 |
| POST | /:configurationId/revisions | Create the next revision from the tip |

No PATCH or DELETE is exposed. Configuration archive/restore and daily-report references are deferred. Archived wells and projects remain readable. Writes require both parents to be available and lock Project → Well → configuration. Configuration and children are inserted atomically.

## Verification and next work

Migration 0007 and its snapshot/journal were authored to match the current Drizzle model because the connector environment cannot run drizzle-kit. Before merging, use the repository's real Bun toolchain to run format/lint/typecheck, regenerate or reconcile migration metadata if necessary, and apply migrations to a disposable development database only. Do not edit an already applied historical migration. No new automated tests were requested; concurrency and engineering verification remain open.

## Shared engineering engine

The independent `packages/engineering` workspace imports only validation types. The API computes all engineering results and the frontend displays them, so formulas are not duplicated across clients. The lockfile contains an internal workspace link; no external dependency was introduced.

For validated uniform tubular inputs, convert diameters from inches to metres (0.0254 m/in). Compute internal volume from π × ID² / 4 × length; closed displacement from π × OD² / 4 × length; steel displacement is the difference. Convert cubic metres to US petroleum barrels with 0.158987294928 m³/bbl. The engine accumulates lengths in integer centimetres and does not round volume intermediates. Display rounding does not change stored inputs.

Unmodeled nonzero-length components produce null volumes and null full-string totals; modeled subtotals remain separate. A zero-length interval contributes zero. An explicitly solid modeled component has ID = 0, unlike unknown ID. BHA length sums explicit is_bha membership. Nozzle TFA is π/4 × sum((size/32)² × quantity), in in². The original BHA!G26 formula in DMR-SAVA-009 uses known TFA when positive, otherwise calculates from nozzle groups. Both values and the effective source are exposed; no nozzle groups means unknown area, not zero. Downhole pressure loss is recorded, not predicted.

Annular preview splits the string into measured-depth segments at actual-geometry boundaries. It assumes the string begins at MD 0 and that overlapping tubulars are nested only when their diameters are physically compatible; use the innermost bore. Gaps, ambiguous overlaps, tools with unmodeled geometry, and nominal OD >= bore invalidate affected segments. Return unknown total if any segment is unresolved, alongside modeled subtotal and depth coverage. This is not an engineering clearance check or historical geometry snapshot. Current geometry changes invalidate the preview cache. The existing actual-geometry query is unpaginated and complex overlapping interval sets should be performance-reviewed before production use.

## Web workspace

- /drill-string follows the verified active well; /wells/$wellId/drill-string opens a fixed well, including archived historical records.
- Server-paginated configuration history, preceding/succeeding revision links, ordered tool forms, BHA flags, bit/nozzle groups, volume summary, annular segment details, and schematic assembly (not to scale).
- A revision is a complete replacement input; older snapshots remain immutable. Only chain tips can be revised, enforced by the API. Parent archival disables editing; server locks remain authoritative.
- Existing theme tokens and UI components are reused. No independent configuration deletion or archive operation is provided.

## Development fixtures

`bun run db:seed` adds two fictional snapshots to available DEMO-01: a fully modeled tubular assembly and a revision containing unmodeled motor/bit with nozzle groups. Deterministic seed IDs make repeated runs non-destructive. The seed skips unavailable parents and does not reset existing data.

## Remaining boundaries

The current module supports input snapshots and nominal engineering calculations, not hydraulics, ECD, hole cleaning or operational certification. The annular preview is based on live geometry; a future Daily Mud Report must reference immutable input and geometry versions plus an engine version for reproducible history. Authentication, report integration, source import and automated tests remain outside this milestone. No build, lint or migration execution was possible in the connector environment; verify with the actual toolchain before release.
