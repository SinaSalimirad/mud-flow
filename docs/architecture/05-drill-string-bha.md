# Drill String & BHA — Backend foundation

## Source and scope

The BHA worksheet of the supplied daily mud reports contains an ordered string of tools, length (m), OD and ID (in), calculated displacement/capacity columns, bit details, nozzles, known TFA and downhole-tool pressure loss. DMR-SAVA-009 records drill pipe, HWDP and a whipstock; the whipstock has no recorded ID. The sheet calculates the first component's residual length from a reference depth and other lengths. These observations inform the input contract, not an endorsement of the spreadsheet's hydraulic calculations.

This first implementation stores inputs and immutable configuration revisions. It deliberately does not calculate engineering outputs, associate revisions with daily reports, implement a UI, or import Excel data.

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
| GET | /:configurationId | Snapshot with ordered components and optional bit/nozzles |
| POST | / | Create revision 1 |
| POST | /:configurationId/revisions | Create the next revision from the tip |

No PATCH or DELETE is exposed. Configuration archive/restore and daily-report references are deferred. Archived wells and projects remain readable. Writes require both parents to be available and lock Project → Well → configuration. Configuration and children are inserted atomically.

## Verification and next work

Migration 0007 and its snapshot/journal were authored to match the current Drizzle model because the connector environment cannot run drizzle-kit. Before merging, use the repository's real Bun toolchain to run format/lint/typecheck, regenerate or reconcile migration metadata if necessary, and apply migrations to a disposable development database only. Do not edit an already applied historical migration. No new automated tests were requested; concurrency and engineering verification remain open.

Next: agree on the shared engineering engine's treatment of unmodeled components, known vs nozzle-derived TFA, partial/unknown results, rounding, and annular segmentation. Then add configuration/history UI, seed fixtures and report integration. Authentication remains out of scope.
