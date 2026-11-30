import { and, asc, desc, eq } from "drizzle-orm";
import type { MudPitConfigurationCreate, MudPitListQuery } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { mudPitConfigurationItems, mudPitConfigurations } from "../../db/schema";

export type ConfigurationRecord = typeof mudPitConfigurations.$inferSelect;

export function findPage(wellId: string, input: MudPitListQuery, executor: DB | Transaction = db) {
  return executor.select().from(mudPitConfigurations)
    .where(eq(mudPitConfigurations.well_id, wellId))
    .orderBy(desc(mudPitConfigurations.created_at), desc(mudPitConfigurations.id))
    .limit(input.page_size + 1)
    .offset((input.page - 1) * input.page_size);
}

export async function findById(wellId: string, configurationId: string, executor: DB | Transaction = db) {
  const [record] = await executor.select().from(mudPitConfigurations).where(and(
    eq(mudPitConfigurations.well_id, wellId),
    eq(mudPitConfigurations.id, configurationId),
  )).limit(1);
  return record;
}

export async function findByIdForUpdate(wellId: string, configurationId: string, tx: Transaction) {
  const [record] = await tx.select().from(mudPitConfigurations).where(and(
    eq(mudPitConfigurations.well_id, wellId),
    eq(mudPitConfigurations.id, configurationId),
  )).limit(1).for("update");
  return record;
}

export async function findSuccessor(configurationId: string, tx: DB | Transaction) {
  const [record] = await tx.select({ id: mudPitConfigurations.id })
    .from(mudPitConfigurations)
    .where(eq(mudPitConfigurations.supersedes_id, configurationId)).limit(1);
  return record;
}

export function findItems(configurationId: string, executor: DB | Transaction) {
  return executor.select().from(mudPitConfigurationItems)
    .where(eq(mudPitConfigurationItems.configuration_id, configurationId))
    .orderBy(asc(mudPitConfigurationItems.position));
}

export async function createConfiguration(
  wellId: string,
  input: MudPitConfigurationCreate,
  revision: number,
  supersedesId: string | null,
  tx: Transaction,
) {
  const [record] = await tx.insert(mudPitConfigurations).values({
    well_id: wellId,
    name: input.name,
    description: input.description,
    revision,
    supersedes_id: supersedesId,
  }).returning();
  if (!record) throw new Error("Configuration insertion returned no record.");
  return record;
}

export async function createItems(configurationId: string, pits: MudPitConfigurationCreate["pits"], tx: Transaction) {
  await tx.insert(mudPitConfigurationItems).values(pits.map((item, index) => ({
    ...item,
    configuration_id: configurationId,
    position: index + 1,
  })));
}

