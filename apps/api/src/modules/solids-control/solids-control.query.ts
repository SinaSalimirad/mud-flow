import { and, asc, desc, eq } from "drizzle-orm";
import type { SolidsControlConfigurationCreate, SolidsControlListQuery } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { solidsControlConfigurationItems, solidsControlConfigurations } from "../../db/schema";

export type ConfigurationRecord = typeof solidsControlConfigurations.$inferSelect;

export function findPage(wellId: string, input: SolidsControlListQuery, executor: DB | Transaction = db) {
  return executor.select().from(solidsControlConfigurations)
    .where(eq(solidsControlConfigurations.well_id, wellId))
    .orderBy(desc(solidsControlConfigurations.created_at), desc(solidsControlConfigurations.id))
    .limit(input.page_size + 1)
    .offset((input.page - 1) * input.page_size);
}

export async function findById(wellId: string, configurationId: string, executor: DB | Transaction = db) {
  const [record] = await executor.select().from(solidsControlConfigurations).where(and(
    eq(solidsControlConfigurations.well_id, wellId),
    eq(solidsControlConfigurations.id, configurationId),
  )).limit(1);
  return record;
}

export async function findByIdForUpdate(wellId: string, configurationId: string, tx: Transaction) {
  const [record] = await tx.select().from(solidsControlConfigurations).where(and(
    eq(solidsControlConfigurations.well_id, wellId),
    eq(solidsControlConfigurations.id, configurationId),
  )).limit(1).for("update");
  return record;
}

export async function findSuccessor(configurationId: string, tx: DB | Transaction) {
  const [record] = await tx.select({ id: solidsControlConfigurations.id })
    .from(solidsControlConfigurations)
    .where(eq(solidsControlConfigurations.supersedes_id, configurationId)).limit(1);
  return record;
}

export function findItems(configurationId: string, executor: DB | Transaction) {
  return executor.select().from(solidsControlConfigurationItems)
    .where(eq(solidsControlConfigurationItems.configuration_id, configurationId))
    .orderBy(asc(solidsControlConfigurationItems.position));
}

export async function createConfiguration(
  wellId: string,
  input: SolidsControlConfigurationCreate,
  revision: number,
  supersedesId: string | null,
  tx: Transaction,
) {
  const [record] = await tx.insert(solidsControlConfigurations).values({
    well_id: wellId,
    name: input.name,
    description: input.description,
    revision,
    supersedes_id: supersedesId,
  }).returning();
  if (!record) throw new Error("Configuration insertion returned no record.");
  return record;
}

export async function createItems(configurationId: string, equipment: SolidsControlConfigurationCreate["equipment"], tx: Transaction) {
  await tx.insert(solidsControlConfigurationItems).values(equipment.map((item, index) => ({
    ...item,
    configuration_id: configurationId,
    position: index + 1,
  })));
}

