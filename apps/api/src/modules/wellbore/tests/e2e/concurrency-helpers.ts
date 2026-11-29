import { sql } from "drizzle-orm";
import type { DB, Transaction } from "../../../../db";

async function waitForRequestsToBlock(database: DB, count: number) {
  const deadline = Date.now() + 2500;
  while (Date.now() < deadline) {
    const result = await database.execute<{
      waiting: number;
    }>(sql`SELECT count(DISTINCT pid)::integer AS waiting
      FROM pg_stat_activity WHERE datname = current_database() AND usename = current_user
        AND pid <> pg_backend_pid() AND wait_event_type = 'Lock'`);
    if ((result.rows[0]?.waiting ?? 0) >= count) return;
    await Bun.sleep(10);
  }
  throw new Error(
    "The concurrent HTTP requests did not reach independent PostgreSQL lock waits.",
  );
}

/** Queue real HTTP requests behind a real database lock; neither request's success order is assumed. */
export async function simultaneousRequests(
  database: DB,
  lock: (tx: Transaction) => Promise<unknown>,
  operations: Array<() => Promise<Response>>,
) {
  const ready = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const holder = database
    .transaction(async (tx) => {
      await lock(tx);
      ready.resolve();
      await release.promise;
    })
    .then(
      () => ({ ok: true as const }),
      (error: unknown) => {
        ready.reject(error);
        return { ok: false as const, error };
      },
    );
  let requests: Promise<PromiseSettledResult<Response>[]> | undefined;
  try {
    await ready.promise;
    requests = Promise.allSettled(operations.map((operation) => operation()));
    await waitForRequestsToBlock(database, operations.length);
  } finally {
    release.resolve();
    await holder;
    if (requests) await requests;
  }
  const held = await holder;
  if (!held.ok) throw held.error;
  if (!requests) throw new Error("No HTTP requests were started.");
  return (await requests).map((result) => {
    if (result.status === "rejected") throw result.reason;
    return result.value;
  });
}
