import { and, asc, eq, isNull } from "drizzle-orm";
import type { WellListQuery } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { projects, wells } from "../../db/schema";

export async function findPage({ page, page_size, project_id }: WellListQuery) {
  return db
    .select({ id: wells.id, name: wells.name, project_name: projects.name })
    .from(wells)
    .innerJoin(projects, eq(wells.project_id, projects.id))
    .where(
      and(
        isNull(wells.archived_at),
        isNull(projects.archived_at),
        project_id ? eq(wells.project_id, project_id) : undefined,
      ),
    )
    .orderBy(asc(wells.name), asc(wells.id))
    .limit(page_size + 1)
    .offset((page - 1) * page_size);
}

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

/** Resolve the parent without locking; mutation guards must re-read the well after locking Project. */
export async function findParentById(wellId: string, executor: Transaction) {
  const [well] = await executor
    .select({ project_id: wells.project_id })
    .from(wells)
    .where(eq(wells.id, wellId))
    .limit(1);
  return well;
}

/** Acquire only after the Project lock, including the latest relationship and archive state. */
export async function findByIdForShare(wellId: string, executor: Transaction) {
  const [well] = await executor
    .select({
      id: wells.id,
      project_id: wells.project_id,
      archived_at: wells.archived_at,
    })
    .from(wells)
    .where(eq(wells.id, wellId))
    .limit(1)
    .for("share");
  return well;
}
