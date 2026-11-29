import { describe, expect, it } from "bun:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { withCommittedTestWells } from "./service-test-helpers";
import { openGuardedTestPool } from "./test-database";

describe("live test database identity safeguards", () => {
  it("rejects a wrong guard token before fixture writes or cleanup", async () => {
    await expect(
      openGuardedTestPool({
        ...process.env,
        TEST_DATABASE_TOKEN: "incorrect-marker-at-least-32-characters",
      }),
    ).rejects.toThrow("marker does not match");
  });
  it("confirms the dedicated marker and a non-superuser role", async () => {
    const pool = await openGuardedTestPool();
    try {
      const result = await pool.query<{
        role: string;
        superuser: boolean;
        marker: string;
      }>(`SELECT current_user AS role, r.rolsuper AS superuser, e.purpose AS marker
        FROM pg_roles r CROSS JOIN mudflow_test.environment e WHERE r.rolname = current_user`);
      expect(result.rows[0]?.superuser).toBe(false);
      expect(result.rows[0]?.marker).toBe("wellbore-tests");
    } finally {
      await pool.end();
    }
  });
  it("cleans only its own generated fixtures while preserving other test records", async () => {
    const pool = await openGuardedTestPool();
    const database = drizzle(pool, { casing: "snake_case" });
    try {
      await withCommittedTestWells(
        database,
        async ({ wellA: preservedWell }) => {
          let removedWell = "";
          await withCommittedTestWells(database, async ({ wellA }) => {
            removedWell = wellA;
          });
          const preserved = await pool.query(
            "SELECT id FROM wells WHERE id = $1",
            [preservedWell],
          );
          const removed = await pool.query(
            "SELECT id FROM wells WHERE id = $1",
            [removedWell],
          );
          expect(preserved.rows).toHaveLength(1);
          expect(removed.rows).toHaveLength(0);
        },
      );
    } finally {
      await pool.end();
    }
  });
});
