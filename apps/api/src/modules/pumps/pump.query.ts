import { and, asc, desc, eq } from "drizzle-orm";
import type { PumpConfigurationCreate, PumpListQuery } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { pumpConfigurationItems, pumpConfigurations } from "../../db/schema";

export type ConfigurationRecord = typeof pumpConfigurations.$inferSelect;

export function findPage(wellId: string, input: PumpListQuery, executor: DB | Transaction = db) {
  return executor.select().from(pumpConfigurations)
    .where(eq(pumpConfigurations.well_id, wellId))
    .orderBy(desc(pumpConfigurations.created_at), desc(pumpConfigurations.id))
    .limit(input.page_size + 1)
    .offset((input.page - 1) * input.page_size);
}

export async function findById(wellId: string, configurationId: string, executor: DB | Transaction = db) {
  const [record] = await executor.select().from(pumpConfigurations).where(and(
    eq(pumpConfigurations.well_id, wellId),
    eq(pumpConfigurations.id, configurationId),
  )).limit(1);
  return record;
}

export async function findByIdForUpdate(wellId: string, configurationId: string, tx: Transaction) {
  const [record] = await tx.select().from(pumpConfigurations).where(and(
    eq(pumpConfigurations.well_id, wellId),
    eq(pumpConfigurations.id, configurationId),
  )).limit(1).for("update");
  return record;
}

export async function findSuccessor(configurationId: string, tx: DB | Transaction) {
  const [record] = await tx.select({ id: pumpConfigurations.id })
    .from(pumpConfigurations)
    .where(eq(pumpConfigurations.supersedes_id, configurationId)).limit(1);
  return record;
}

export function findItems(configurationId: string, executor: DB | Transaction) {
  return executor.select().from(pumpConfigurationItems)
    .where(eq(pumpConfigurationItems.configuration_id, configurationId))
    .orderBy(asc(pumpConfigurationItems.position));
}

export async function createConfiguration(
  wellId: string,
  input: PumpConfigurationCreate,
  revision: number,
  supersedesId: string | null,
  tx: Transaction,
) {
  const [record] = await tx.insert(pumpConfigurations).values({
    well_id: wellId,
    name: input.name,
    description: input.description,
    standpipe_pressure_psi: input.standpipe_pressure_psi,
    revision,
    supersedes_id: supersedesId,
  }).returning();
  if (!record) throw new Error("Configuration insertion returned no record.");
  return record;
}

export async function createItems(configurationId: string, pumps: PumpConfigurationCreate["pumps"], tx: Transaction) {
  await tx.insert(pumpConfigurationItems).values(pumps.map((pump, index) => ({
    ...pump,
    configuration_id: configurationId,
    position: index + 1,
  })));
}

