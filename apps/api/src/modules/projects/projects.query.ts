import { and, asc, eq, isNull, or, sql } from "drizzle-orm";
import type { ProjectCreate, ProjectListQuery, ProjectUpdate } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { projects } from "../../db/schema";

export async function findPage(input: ProjectListQuery) {
  const { page, page_size, search, status } = input;
  const matchesSearch = search
    ? or(
        sql`position(lower(${search}) in lower(${projects.name})) > 0`,
        sql`position(lower(${search}) in lower(${projects.field})) > 0`,
      )
    : undefined;
  return db
    .select()
    .from(projects)
    .where(
      and(
        isNull(projects.archived_at),
        matchesSearch,
        status ? eq(projects.status, status) : undefined,
      ),
    )
    .orderBy(asc(projects.name), asc(projects.id))
    .limit(page_size + 1)
    .offset((page - 1) * page_size);
}

export async function findById(id: string, executor: DB | Transaction = db) {
  const [record] = await executor
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), isNull(projects.archived_at)))
    .limit(1);
  return record;
}

export async function findByIdForUpdate(id: string, tx: Transaction) {
  const [record] = await tx
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), isNull(projects.archived_at)))
    .limit(1)
    .for("update");
  return record;
}

export async function create(data: ProjectCreate) {
  const [record] = await db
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
  return record;
}

export async function update(id: string, data: ProjectUpdate, tx: Transaction) {
  const [record] = await tx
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
