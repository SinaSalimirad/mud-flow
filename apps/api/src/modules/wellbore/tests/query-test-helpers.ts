import { expect } from "bun:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { DB, Transaction } from "../../../db";
import { projects, wells } from "../../../db/schema";

export const testDatabaseUrl = process.env.TEST_DATABASE_URL;

/** Run integration tests with TEST_DATABASE_URL selecting an already migrated database ending in _test. */
export async function openTestDatabase() {
  if (
    !testDatabaseUrl ||
    !new URL(testDatabaseUrl).pathname.endsWith("_test")
  ) {
    throw new Error(
      "TEST_DATABASE_URL must select a dedicated database ending in _test.",
    );
  }
  // Query imports initialize the normal pool, but every test query uses the dedicated executor.
  const previousUrl = process.env.DATABASE_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.DATABASE_URL = testDatabaseUrl;
  // Bun uses NODE_ENV=test; the existing application bootstrap accepts only development/production.
  if (previousNodeEnv === "test") process.env.NODE_ENV = "development";
  let queries: typeof import("../index");
  try {
    queries = await import("../index");
  } finally {
    if (previousUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousUrl;
    if (previousNodeEnv === "test") process.env.NODE_ENV = previousNodeEnv;
  }
  const pool = new Pool({
    connectionString: testDatabaseUrl,
    max: 4,
    connectionTimeoutMillis: 5000,
  });
  return {
    database: drizzle(pool, { casing: "snake_case" }),
    queries,
    close: () => pool.end(),
  };
}
export type QueryTestContext = Awaited<ReturnType<typeof openTestDatabase>>;

type TestWells = { wellA: string; wellB: string };

/** Each test owns its fixtures and rolls them back, leaving existing test data untouched. */
export async function withTestWells(
  database: DB,
  run: (tx: Transaction, ids: TestWells) => Promise<void>,
): Promise<void> {
  const rollback = new Error("Roll back test fixtures");
  try {
    await database.transaction(async (tx) => {
      const ids = await insertTestWells(tx);
      await run(tx, ids);
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  }
}

/** Drizzle retains the original PostgreSQL error as the query error's cause. */
export async function expectPostgresError(
  operation: Promise<unknown>,
  code: string,
) {
  try {
    await operation;
  } catch (error) {
    expect(error).toHaveProperty("cause.code", code);
    return;
  }
  throw new Error(`Expected PostgreSQL error ${code}`);
}

/** Shared fixture insertion also supports committed fixtures for tests spanning connections. */
export async function insertTestWells(executor: DB | Transaction) {
  const [project] = await executor
    .insert(projects)
    .values({
      organizationId: crypto.randomUUID(),
      name: "Wellbore query test",
      field: "Test field",
    })
    .returning();
  if (!project) throw new Error("Project fixture was not inserted");
  const inserted = await executor
    .insert(wells)
    .values([
      {
        project_id: project.id,
        name: "Well A",
        designation: "development",
        well_type: "directional",
        rig_name: "Test rig",
        rig_type: "onshore",
      },
      {
        project_id: project.id,
        name: "Well B",
        designation: "development",
        well_type: "directional",
        rig_name: "Test rig",
        rig_type: "onshore",
      },
    ])
    .returning();
  const [wellA, wellB] = inserted;
  if (!wellA || !wellB) throw new Error("Well fixtures were not inserted");

  return { projectId: project.id, wellA: wellA.id, wellB: wellB.id };
}
