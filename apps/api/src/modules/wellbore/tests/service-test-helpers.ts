import { eq, inArray, sql } from "drizzle-orm";
import type { DB, Transaction } from "../../../db";
import {
  projects,
  wellboreGeometryIntervals,
  wellboreGeometryProgramSections,
  wellboreSurveyStations,
  wells,
} from "../../../db/schema";
import { insertTestWells } from "./query-test-helpers";

/** Separate connections need committed fixtures; cleanup only touches generated fixture identities. */
export async function withCommittedTestWells(
  database: DB,
  run: (ids: Awaited<ReturnType<typeof insertTestWells>>) => Promise<void>,
) {
  const ids = await database.transaction(insertTestWells);
  try {
    await run(ids);
  } finally {
    await database.transaction(async (tx) => {
      const wellIds = [ids.wellA, ids.wellB];
      await tx
        .delete(wellboreGeometryIntervals)
        .where(inArray(wellboreGeometryIntervals.well_id, wellIds));
      await tx
        .delete(wellboreGeometryProgramSections)
        .where(inArray(wellboreGeometryProgramSections.well_id, wellIds));
      await tx
        .delete(wellboreSurveyStations)
        .where(inArray(wellboreSurveyStations.well_id, wellIds));
      await tx.delete(wells).where(inArray(wells.id, wellIds));
      await tx.delete(projects).where(eq(projects.id, ids.projectId));
    });
  }
}

/** Observe an actual PostgreSQL lock wait rather than depending on timing-based sleeps. */
async function waitForBlockedWriter(database: DB, holderPid: number) {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const result = await database.execute<{ blocked: boolean }>(sql`
      SELECT EXISTS (
        SELECT 1 FROM pg_stat_activity WHERE ${holderPid} = ANY(pg_blocking_pids(pid))
      ) AS blocked
    `);
    if (result.rows[0]?.blocked) return;
    await Bun.sleep(10);
  }
  throw new Error(
    "Concurrent PATCH did not wait for the locked engineering record",
  );
}

/** Hold the first transaction until PostgreSQL confirms the competing service is blocked. */
export async function runBlockedPatch(
  database: DB,
  lock: (tx: Transaction) => Promise<unknown>,
  firstPatch: (tx: Transaction) => Promise<unknown>,
  secondPatch: () => Promise<unknown>,
) {
  const locked = Promise.withResolvers<number>();
  const release = Promise.withResolvers<void>();
  const holder = database
    .transaction(async (tx) => {
      await lock(tx);
      const result = await tx.execute<{ pid: number }>(
        sql`SELECT pg_backend_pid() AS pid`,
      );
      const pid = result.rows[0]?.pid;
      if (pid === undefined) throw new Error("Missing backend PID");
      locked.resolve(pid);
      await release.promise;
      await firstPatch(tx);
    })
    .then(
      () => ({ success: true as const }),
      (error: unknown) => {
        locked.reject(error);
        return { success: false as const, error };
      },
    );
  let waiter: Promise<PromiseSettledResult<unknown>> | undefined;
  try {
    const pid = await locked.promise;
    waiter = secondPatch().then(
      (value) => ({ status: "fulfilled" as const, value }),
      (reason: unknown) => ({ status: "rejected" as const, reason }),
    );
    await waitForBlockedWriter(database, pid);
  } finally {
    release.resolve();
    await holder;
    if (waiter) await waiter;
  }
  const result = await holder;
  if (!result.success) throw result.error;
  if (!waiter) throw new Error("Concurrent PATCH was not started");
  return waiter;
}
