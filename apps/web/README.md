# MudFlow Wellbore Workspace

React + Vite, Tailwind CSS v4, local shadcn-compatible Radix components, TanStack Router/Query/Table/Form and Eden Treaty. All engineering request and response contracts come from the existing `validation` workspace. `App` is a type-only import from the API workspace. No mock records or server formulas are used.

## Run locally

From the repository root, after applying the patch:

```sh
bun install
cp apps/web/.env.example apps/web/.env
bunx biome check --write apps/web
bun run --cwd apps/web typecheck
bun run --cwd apps/web build
```

Commit the regenerated `bun.lock` after verification. Do not use a frozen install until the new dependencies have been resolved. The patch intentionally does not fabricate a lockfile.

Configure the existing API and PostgreSQL according to the API documentation. Keep the API on a controlled development network because authentication is not implemented. The default browser origin is `http://localhost:4000`; configure `WEB_ORIGIN` on the API to match the actual browser origin and `VITE_API_URL` to match the API origin. Default API port is 4001. Then start the API and web workspaces:

```sh
bun run --cwd apps/api dev
# In a separate terminal:
bun run --cwd apps/web dev
```

Open http://localhost:4000 and enter an existing well UUID. There is no Well/Project list or creation endpoint in the current backend. Use a development well already present in PostgreSQL; do not use production data. Routes are also directly navigable:

- `/wells/$wellId/geometry`
- `/wells/$wellId/geometry/program`
- `/wells/$wellId/survey`

## Behavior

- All three resources support live create, list, detail, partial update and confirmed deletion.
- Forms use the shared full-record Zod schemas, preserve nullable values and send only changed fields in PATCH. An open-hole transition requires explicit clearing of incompatible tubular properties.
- Queries are keyed by well and resource; mutations invalidate the relevant collection. No optimistic mutation of engineering records is performed.
- The UI includes search and display pagination over the complete API collection. Server-side pagination is deferred; this is not a replacement for it.
- The resizable desktop preview shows stored physical intervals or planned termination depths and inclination versus MD, not calculated volumes or a spatial trajectory. North reference, tie-in and engineering calculations remain outside scope.
- `globals.css` reproduces the existing Graphite & Teal v1.0 OKLCH token values, with imports adapted for this web workspace. No new palette is introduced. Use semantic CSS classes for future work. Radix-based UI primitives are implemented locally; running the shadcn CLI may overwrite theme or component files, so review generated diffs.

## Verification checklist

After installing dependencies, verify the workspace typecheck, production build, repository lint, and existing API tests using the guarded test database. Open a development well and test all three resources: create, edit, refresh, select, filter, paginate, delete, invalid input and conflict response. Confirm that a changed section type requires clearing incompatible properties and that the preview updates after mutation.

The patch has only been syntax-checked offline; dependency resolution, full type checking, Vite build, browser rendering and live API calls have not been verified. Do not merge or deploy until these checks pass.
