import { expect } from "bun:test";
import { drizzle } from "drizzle-orm/node-postgres";
import type { DB, Transaction } from "../../../db";
import { projects, wells } from "../../../db/schema";
import { openGuardedTestPool, testDatabaseConfig } from "./test-database";

/** The test runner validates the dedicated target before loading any application modules. */
export async function openTestDatabase() {
  const config = testDatabaseConfig();
  if (process.env.DATABASE_URL !== config.url)
    throw new Error(
      "Run database tests through the test runner so DATABASE_URL selects the guarded test database before imports.",
    );
  const pool = await openGuardedTestPool();
  try {
    const queries = await import("../index");
    return {
      database: drizzle(pool, { casing: "snake_case" }),
      queries,
      close: () => pool.end(),
    };
  } catch (error) {
    await pool.end();
    throw error;
  }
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
