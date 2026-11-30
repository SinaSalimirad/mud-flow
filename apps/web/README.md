# MudFlow Wellbore Workspace

React + Vite, Tailwind CSS v4, local shadcn-compatible Radix components, TanStack Router/Query/Table/Form and Eden Treaty. All engineering request and response contracts come from the existing `validation` workspace. `App` is a type-only import from the API workspace. No mock records or server formulas are used.

## Run locally

From the repository root:

```sh
bun install --frozen-lockfile
cp apps/web/.env.example apps/web/.env
bunx biome check --write apps/web
bun run --cwd apps/web typecheck
bun run --cwd apps/web build
```

Configure the existing API and PostgreSQL according to the API documentation. Keep the API on a controlled development network because authentication is not implemented. The default browser origin is `http://localhost:4000`; configure `WEB_ORIGIN` on the API to match the actual browser origin and `VITE_API_URL` to match the API origin. Default API port is 4001. Then start the API and web workspaces:

```sh
bun run --cwd apps/api dev
# In a separate terminal:
bun run --cwd apps/web dev
```

Open http://localhost:4000 and click a well name. The picker loads non-archived
wells and their project names from the paginated `GET /api/v1/wells` endpoint.

Workspace routes do not contain well identifiers:

- `/wellbore/geometry`
- `/wellbore/program`
- `/wellbore/survey`

The selected well is kept in React state and session storage for the current tab.
Refresh preserves it; opening a workspace without a selection redirects to the well list.
A copied workspace URL does not identify a specific well. Database UUIDs remain internal
to API requests. Existing UUID-based browser URLs are no longer supported.

## Demo well data

With a development PostgreSQL database configured in `apps/api/.env`, run from the repository root:

```sh
bun run --cwd apps/api db:migrate
bun run db:seed
bun run dev
```

Open http://localhost:4000 and click **DEMO-01**.
The seed creates DEMO-01 with 6 actual intervals (conductor, casing, liner and open hole),
6 planned sections and 16 survey stations. Actual depth is 4,200 m and planned depth is
4,500 m; the survey builds from vertical to 65 degrees. All values are illustrative.
Use the workspace tabs to explore the program and survey previews.

The seed only runs with `NODE_ENV=development` (the default). It inserts the demo in one
transaction and skips it if the demo project already exists, preserving any edits or
deletions you make. It does not reset or repair an existing demo or modify other projects.

## Workspace behavior

- All three resources support live create, list, detail, partial update and confirmed deletion.
- Forms use the shared full-record Zod schemas, preserve nullable values and send only changed fields in PATCH. An open-hole transition requires explicit clearing of incompatible tubular properties.
- Queries are keyed by well and resource; mutations invalidate the relevant collection. No optimistic mutation of engineering records is performed.
- The UI includes search and display pagination over the complete API collection. Server-side pagination is deferred; this is not a replacement for it.
- The resizable desktop preview shows stored physical intervals or planned termination depths and inclination versus MD, not calculated volumes or a spatial trajectory. North reference, tie-in and engineering calculations remain outside scope.
- `globals.css` uses the default shadcn/ui Neutral color tokens for light and dark modes. Use semantic CSS classes for future work. Radix-based UI primitives are implemented locally; running the shadcn CLI may overwrite theme or component files, so review generated diffs.

## Verification checklist

Run the frontend tests without PostgreSQL:

```sh
bun run test:web
```

The Bun suite uses Happy DOM and React Testing Library with simulated API responses.
It covers resource CRUD, nullable-column search, network/HTTP errors, open-hole
transitions, failed-save retry, and well selection across navigation and remounts.
Run `bun run test` with the guarded test database configured for both frontend and
database-backed API coverage; see [Wellbore tests](../../docs/testing/wellbore-tests.md).

After installing dependencies, verify the workspace typecheck, production build, repository lint, and existing API tests using the guarded test database. Open a development well and test all three resources: create, edit, refresh, select, filter, paginate, delete, invalid input and conflict response. Confirm that a changed section type requires clearing incompatible properties and that the preview updates after mutation.

Browser rendering and interactive flows need manual verification with the API running.
