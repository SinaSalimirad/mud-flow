import { and, asc, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import type {
  ProjectArchiveFilter,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from "validation";
import { type DB, db, type Transaction } from "../../db";
import { projects } from "../../db/schema";

export type ProjectRecord = typeof projects.$inferSelect;

function archiveScope(archive: ProjectArchiveFilter) {
  if (archive === "available") return isNull(projects.archived_at);
  if (archive === "archived") return isNotNull(projects.archived_at);
  return undefined;
}

/** Organization filtering is a data-access filter, not authorization or tenant isolation. */
export async function findPage(
  input: ProjectListQuery,
  executor: DB | Transaction = db,
): Promise<ProjectRecord[]> {
  const {
    page,
    page_size,
    search,
    status,
    organization_id,
    archive = "available",
  } = input;
  const matchesSearch = search
    ? or(
        sql`position(lower(${search}) in lower(${projects.name})) > 0`,
        sql`position(lower(${search}) in lower(${projects.field})) > 0`,
      )
    : undefined;
  return executor
    .select()
    .from(projects)
    .where(
      and(
        archiveScope(archive),
        matchesSearch,
        status ? eq(projects.status, status) : undefined,
        organization_id
          ? eq(projects.organizationId, organization_id)
          : undefined,
      ),
    )
    .orderBy(asc(projects.name), asc(projects.id))
    .limit(page_size + 1)
    .offset((page - 1) * page_size);
}

export async function findById(
  id: string,
  executor: DB | Transaction = db,
  archive: ProjectArchiveFilter = "available",
): Promise<ProjectRecord | undefined> {
  const [record] = await executor
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), archiveScope(archive)))
    .limit(1);
  return record;
}

/** The lock lasts until the caller's transaction ends; lifecycle services can request scope "all". */
export async function findByIdForUpdate(
  id: string,
  executor: Transaction,
  archive: ProjectArchiveFilter = "available",
): Promise<ProjectRecord | undefined> {
  const [record] = await executor
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), archiveScope(archive)))
    .limit(1)
    .for("update");
  return record;
}

/** Shared lifecycle lock conflicts with archive updates while allowing independent child writes. */
export async function findByIdForShare(
  id: string,
  executor: Transaction,
): Promise<ProjectRecord | undefined> {
  const [record] = await executor
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1)
    .for("share");
  return record;
}

export async function create(
  data: ProjectCreate,
  executor: DB | Transaction = db,
): Promise<ProjectRecord> {
  const [record] = await executor
    .insert(projects)
    .values({
      organizationId: data.organizationId,
      name: data.name,
      field: data.field,
      description: data.description,
      startDate: data.startDate,
      endDate: data.endDate,
      currency: data.currency,
    })
    .returning();
  if (!record) throw new Error("Insert did not return a project record.");
  return record;
}

export async function update(
  id: string,
  data: ProjectUpdate,
  executor: DB | Transaction = db,
): Promise<ProjectRecord | undefined> {
  const [record] = await executor
    .update(projects)
    .set({
      name: data.name,
      field: data.field,
      description: data.description,
      status: data.status,
      startDate: data.startDate,
      endDate: data.endDate,
      currency: data.currency,
    })
    .where(and(eq(projects.id, id), isNull(projects.archived_at)))
    .returning();
  return record;
}

// Services lock Project first; dependent writes hold shared Project and Well locks until commit.
export async function archive(
  id: string,
  archivedAt: Date,
  executor: DB | Transaction = db,
): Promise<ProjectRecord | undefined> {
  const [record] = await executor
    .update(projects)
    .set({ archived_at: archivedAt })
    .where(and(eq(projects.id, id), isNull(projects.archived_at)))
    .returning();
  return record;
}

export async function restore(
  id: string,
  executor: DB | Transaction = db,
): Promise<ProjectRecord | undefined> {
  const [record] = await executor
    .update(projects)
    .set({ archived_at: null })
    .where(and(eq(projects.id, id), isNotNull(projects.archived_at)))
    .returning();
  return record;
}
