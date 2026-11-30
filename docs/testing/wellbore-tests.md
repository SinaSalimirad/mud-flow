# Wellbore tests

Tests use Bun, React Testing Library with Happy DOM, the actual Elysia app, Drizzle, and PostgreSQL. No authentication or authorization exists; well-scoping tests verify resource relationships only. Public and multi-tenant production access remains unsupported.

## Test commands

Run from the repository root:

| Command                    | Coverage                                                                                         | Database required |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ----------------- |
| `bun run test:web`         | Frontend forms, navigation, search, and API response handling in a simulated DOM                 | No                |
| `bun run test:unit`        | Frontend tests, validation, controller/service-stub tests, HTTP error mapping, generated OpenAPI | No                |
| `bun run test:integration` | Actual queries, services, constraints, transaction rollback, row locks, test-database safeguards | Yes               |
| `bun run test:e2e`         | Every HTTP endpoint through the real application to PostgreSQL, with no layer mocks              | Yes               |
| `bun run test:concurrency` | Transaction, locking, service concurrency, and concurrent HTTP PATCH/POST suites                 | Yes               |
| `bun run test`             | Frontend tests plus all API unit, integration, and E2E suites                                    | Yes               |

The API workspace exposes the API-only commands with `bun run --cwd apps/api <command>`.
The web workspace exposes `bun run --cwd apps/web test`; root `test` and `test:unit`
run it in a separate process before the API suite so DOM globals and frontend mocks
cannot contaminate API tests. Frontend tests have a ten-second per-test timeout.
Do not combine stubbed controller tests and database-backed E2E tests in a single bare `bun test` process: service spies and module-cached application connections could otherwise contaminate integration results. The API runner gives unit tests an intentionally unused loopback database target, separates the phases, and runs each E2E file in a fresh process. Every spawned API test process has a two-minute bound and every individual API test has a 15-second bound.

## Frontend coverage

Happy DOM tests render the real router, query client, forms, tables, dialogs, and
edit/delete menus. Only the browser API URL is configured for tests; a deterministic
fetch fixture supplies API responses without a database or listening server.
CRUD tests cover actual geometry, planned sections, and survey stations, including
changed-field PATCH requests, cache refresh, remounting, and confirmed deletion.
Additional tests cover open-hole tubular clearing, preserving values after a rejected
save, named-well selection, session restoration and invalid sessions, pagination and
nullable-column search, and network failures versus actual HTTP errors.

These are component integration tests, not real-browser end-to-end tests. Layout,
responsive behavior, focus trapping, and browser CORS enforcement still require a
real browser. The database-backed API suite independently verifies storage and
well-list pagination, archived well/project exclusion, and query validation.

## Isolated database setup

No database-backed command falls back to `DATABASE_URL`. Set both `TEST_DATABASE_URL` and `TEST_DATABASE_TOKEN`. The target must:

- Have a name ending in `_test` and an explicitly named database role.
- Be owned by that role, which must have no superuser, CREATEDB, or CREATEROLE privileges.
- Contain the independently checked `mudflow_test.environment` marker matching the database name, role, and token.
- Be accessed without connection-URL query options. Tests refuse `NODE_ENV=production`.

The suffix alone is insufficient. Marker initialization refuses to adopt any existing, nonempty, unmarked database. An already initialized database is checked without replacing its token or resetting data. Do not point these commands at a development or production database.

Example disposable local environment (Docker or the existing Docker-compatible runtime):

```sh
docker run --rm -d --name mud-flow-phase05-test \
  -e POSTGRES_PASSWORD=wellbore-test-only \
  -p 127.0.0.1:55439:5432 postgres:18.6-bookworm

# Wait at most 20 seconds for this disposable instance.
for attempt in $(seq 1 20); do
  docker exec mud-flow-phase05-test pg_isready -U postgres && break
  test "$attempt" -lt 20 || exit 1
  sleep 1
done

docker exec mud-flow-phase05-test psql -U postgres -d postgres -v ON_ERROR_STOP=1 \
  -c "CREATE ROLE mudflow_test LOGIN PASSWORD 'wellbore-test-only' NOSUPERUSER NOCREATEDB NOCREATEROLE" \
  -c "CREATE DATABASE mud_flow_e2e_test OWNER mudflow_test"

export TEST_DATABASE_URL='postgres://mudflow_test:wellbore-test-only@127.0.0.1:55439/mud_flow_e2e_test'
export TEST_DATABASE_TOKEN="$(openssl rand -hex 24)"
bun run test:db:init
bun run test

# Removes only this disposable container and its temporary storage.
docker stop mud-flow-phase05-test
```

The password in this example is for disposable local testing only. Keep the token in the same shell for subsequent test commands; a fresh token will intentionally fail against an existing marker. For a persistent test environment, provision these two variables securely and run initialization only once against its empty database.

The runner verifies the test target and applies the actual committed migrations before database suites. It never creates or resets a database automatically and never calls the production migration entry point. Tests use `public` explicitly as their search path, matching the committed migrations even when the test role has a same-named guard schema. PostgreSQL statement, lock, and idle-transaction timeouts bound failures. No migration history or product schema is changed by test setup.

## Fixtures and cleanup

Existing query/service tests retain rollback-based fixtures. API and cross-connection tests create a minimal committed project and two wells, then remove only records belonging to those generated fixture IDs. Tests never truncate shared tables. Dedicated inspection pools and the application's real pool are closed after each E2E file, including failures. Query/service test pools close in their existing suite teardown.

API checks cover persisted records after mutations, generated UUIDs, timestamp serialization and update hooks, nullable values, all section types and angle boundaries, depth ordering, well-scoped access, invalid merged PATCH states, and unchanged data after failures. Direct PostgreSQL cases independently bypass request validation to exercise CHECK, not-null, foreign-key, unique, NaN, and storage-range rules. PostgreSQL rounds excess numeric scale; the API instead rejects it before insertion. Blank tubular grades are permitted by the existing database but rejected by mutation validation.

## Locking and concurrent requests

Tests use independent connections, `pg_stat_activity`, `pg_blocking_pids`, and `FOR UPDATE NOWAIT` to verify real contention. Polling waits for an observed database condition; elapsed-time sleeps are not assertions. Same-row waiters proceed after commit or rollback, and unrelated rows can be updated while another row is locked.

For incompatible planned-diameter PATCHes, both HTTP requests are queued behind a real row lock before release. Neither success order is assumed: one request succeeds and the other must reject the resulting invalid geometry. Compatible survey edits preserve both changed fields. Concurrent duplicate planned-section and survey POSTs must yield one 201 and one 409, with exactly one persisted row.

The current application and test environment use PostgreSQL's READ COMMITTED default, which the locking suite checks. Row locking protects merged-record validation; it does not solve every stale-client overwrite. Optimistic concurrency for outdated client snapshots remains outside scope.

A deliberate PostgreSQL lock timeout exercises the real HTTP 500 boundary. Its database error is expected in server test logs, while the HTTP payload must contain only the established sanitized error. Failed SQL statements use savepoints so one intentional constraint failure does not abort unrelated assertions.

## OpenAPI limitations

Existing contract tests verify all fifteen wellbore operations plus the paginated well-list endpoint, request/response shapes, nullable fields, UUID path parameters, pagination query parameters, unique operation IDs, units, examples, status codes, and absence of security declarations. E2E tests additionally compare all sixteen emitted operations to the actual app routes.

Custom Zod refinements are not fully represented in the generated JSON Schema: decimal-scale checks lack a generated `multipleOf`, empty-PATCH rejection lacks `minProperties`, and cross-field/merged-state engineering rules are enforced by runtime validation and services. Their operation descriptions document engineering intent. Tests explicitly preserve the stronger runtime behavior instead of relaxing it to match documentation. NaN is not a valid JSON number; literal NaN is malformed JSON, overflowed JSON numbers are rejected by validation, and PostgreSQL NaN is tested directly.

## CI

There is no existing CI workflow in this repository; this phase does not add one. The commands are non-interactive and ready for a dedicated PostgreSQL service with a restricted test role, readiness checks, and both test variables. Missing infrastructure, unsafe identities, a missing marker, or a wrong token fail database commands explicitly; database suites are not silently skipped. Use the same guarded initialization and migration runner in any future CI workflow.
