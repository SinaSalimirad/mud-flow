import { eq } from "drizzle-orm";
import { type DB, db, type Transaction } from "../../db";
import { wells } from "../../db/schema";

/** Parent lookup deliberately selects only the identity needed by dependent resources. */
export async function findById(
  wellId: string,
  executor: DB | Transaction = db,
) {
  const [well] = await executor
    .select({ id: wells.id })
    .from(wells)
    .where(eq(wells.id, wellId))
    .limit(1);
  return well;
}
