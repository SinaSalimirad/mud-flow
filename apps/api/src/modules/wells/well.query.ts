import {
  and,
  asc,
  eq,
  getTableColumns,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import type {
  WellCreate,
  WellListQuery,
  WellManagementListQuery,
  WellUpdate,
} from "validation";
import { type DB, db, type Transaction } from "../../db";
import { projects, wells } from "../../db/schema";

export type WellRecord = typeof wells.$inferSelect;

export async function findPage(
  { page, page_size, project_id }: WellListQuery,
  executor: DB | Transaction = db,
) {
  return executor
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

/** Management archive scope refers to Well only; parent archive state is returned independently. */
export async function findManagementPage(
  input: WellManagementListQuery,
  executor: DB | Transaction = db,
) {
  const {
    page,
    page_size,
    project_id,
    search,
    status,
    designation,
    well_type,
    rig_type,
    archive = "available",
  } = input;
  return executor
    .select({
      ...getTableColumns(wells),
      project_name: projects.name,
      project_archived_at: projects.archived_at,
    })
    .from(wells)
    .innerJoin(projects, eq(wells.project_id, projects.id))
    .where(
      and(
        project_id ? eq(wells.project_id, project_id) : undefined,
        status ? eq(wells.status, status) : undefined,
        designation ? eq(wells.designation, designation) : undefined,
        well_type ? eq(wells.well_type, well_type) : undefined,
        rig_type ? eq(wells.rig_type, rig_type) : undefined,
        archive === "available"
          ? isNull(wells.archived_at)
          : archive === "archived"
            ? isNotNull(wells.archived_at)
            : undefined,
        search
          ? or(
              sql`position(lower(${search}) in lower(${wells.name})) > 0`,
              sql`position(lower(${search}) in lower(${wells.rig_name})) > 0`,
              sql`position(lower(${search}) in lower(${projects.name})) > 0`,
            )
          : undefined,
      ),
    )
    .orderBy(asc(wells.name), asc(wells.id))
    .limit(page_size + 1)
    .offset((page - 1) * page_size);
}

export async function findDetailsById(
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellRecord | undefined> {
  const [well] = await executor
    .select()
    .from(wells)
    .where(eq(wells.id, wellId))
    .limit(1);
  return well;
}

/** Acquire after the shared Project lock; lifecycle operations also need archived Wells. */
export async function findByIdForUpdate(
  wellId: string,
  executor: Transaction,
): Promise<WellRecord | undefined> {
  const [well] = await executor
    .select()
    .from(wells)
    .where(eq(wells.id, wellId))
    .limit(1)
    .for("update");
  return well;
}

export async function create(
  data: WellCreate,
  executor: DB | Transaction = db,
): Promise<WellRecord> {
  const [well] = await executor
    .insert(wells)
    .values({
      project_id: data.project_id,
      name: data.name,
      designation: data.designation,
      well_type: data.well_type,
      spud_date: data.spud_date,
      rig_name: data.rig_name,
      rig_type: data.rig_type,
      water_depth: data.water_depth,
    })
    .returning();
  if (!well) throw new Error("Insert did not return a well record.");
  return well;
}

export async function update(
  wellId: string,
  data: WellUpdate,
  executor: DB | Transaction = db,
): Promise<WellRecord | undefined> {
  const [well] = await executor
    .update(wells)
    .set({
      name: data.name,
      designation: data.designation,
      well_type: data.well_type,
      status: data.status,
      spud_date: data.spud_date,
      rig_name: data.rig_name,
      rig_type: data.rig_type,
      water_depth: data.water_depth,
    })
    .where(and(eq(wells.id, wellId), isNull(wells.archived_at)))
    .returning();
  return well;
}

export async function archive(
  wellId: string,
  archivedAt: Date,
  executor: DB | Transaction = db,
): Promise<WellRecord | undefined> {
  const [well] = await executor
    .update(wells)
    .set({ archived_at: archivedAt })
    .where(and(eq(wells.id, wellId), isNull(wells.archived_at)))
    .returning();
  return well;
}

export async function restore(
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellRecord | undefined> {
  const [well] = await executor
    .update(wells)
    .set({ archived_at: null })
    .where(and(eq(wells.id, wellId), isNotNull(wells.archived_at)))
    .returning();
  return well;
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
export async function findParentById(
  wellId: string,
  executor: DB | Transaction = db,
) {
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
