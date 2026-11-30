import { and, asc, desc, eq } from "drizzle-orm";
import type { MudPropertyConfigurationCreate, MudPropertyListQuery } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { mudPropertyConfigurationItems, mudPropertyConfigurations } from "../../db/schema";

export type ConfigurationRecord = typeof mudPropertyConfigurations.$inferSelect;

export function findPage(wellId: string, input: MudPropertyListQuery, executor: DB | Transaction = db) {
  return executor.select().from(mudPropertyConfigurations)
    .where(eq(mudPropertyConfigurations.well_id, wellId))
    .orderBy(desc(mudPropertyConfigurations.created_at), desc(mudPropertyConfigurations.id))
    .limit(input.page_size + 1)
    .offset((input.page - 1) * input.page_size);
}

export async function findById(wellId: string, configurationId: string, executor: DB | Transaction = db) {
  const [record] = await executor.select().from(mudPropertyConfigurations).where(and(
    eq(mudPropertyConfigurations.well_id, wellId),
    eq(mudPropertyConfigurations.id, configurationId),
  )).limit(1);
  return record;
}

export async function findByIdForUpdate(wellId: string, configurationId: string, tx: Transaction) {
  const [record] = await tx.select().from(mudPropertyConfigurations).where(and(
    eq(mudPropertyConfigurations.well_id, wellId),
    eq(mudPropertyConfigurations.id, configurationId),
  )).limit(1).for("update");
  return record;
}

export async function findSuccessor(configurationId: string, tx: DB | Transaction) {
  const [record] = await tx.select({ id: mudPropertyConfigurations.id })
    .from(mudPropertyConfigurations)
    .where(eq(mudPropertyConfigurations.supersedes_id, configurationId)).limit(1);
  return record;
}

export function findItems(configurationId: string, executor: DB | Transaction) {
  return executor.select().from(mudPropertyConfigurationItems)
    .where(eq(mudPropertyConfigurationItems.configuration_id, configurationId))
    .orderBy(asc(mudPropertyConfigurationItems.position));
}

export async function createConfiguration(
  wellId: string,
  input: MudPropertyConfigurationCreate,
  revision: number,
  supersedesId: string | null,
  tx: Transaction,
) {
  const [record] = await tx.insert(mudPropertyConfigurations).values({
    well_id: wellId,
    name: input.name,
    description: input.description,
    revision,
    supersedes_id: supersedesId,
  }).returning();
  if (!record) throw new Error("Configuration insertion returned no record.");
  return record;
}

export async function createItems(configurationId: string, samples: MudPropertyConfigurationCreate["samples"], tx: Transaction) {
  await tx.insert(mudPropertyConfigurationItems).values(samples.map((item, index) => ({
    ...item,
    configuration_id: configurationId,
    position: index + 1,
  })));
}

