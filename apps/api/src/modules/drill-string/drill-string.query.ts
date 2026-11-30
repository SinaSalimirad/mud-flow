import { and, asc, desc, eq } from "drizzle-orm";
import type { DrillStringCreate, DrillStringListQuery } from "validation";
import { type DB, db, type Transaction } from "../../db";
import {
  drillStringBitDetails,
  drillStringBitNozzles,
  drillStringComponents,
  drillStringConfigurations,
} from "../../db/schema";

export type ConfigurationRecord = typeof drillStringConfigurations.$inferSelect;

export function findPage(wellId: string, input: DrillStringListQuery, executor: DB | Transaction = db) {
  return executor.select().from(drillStringConfigurations)
    .where(eq(drillStringConfigurations.well_id, wellId))
    .orderBy(desc(drillStringConfigurations.created_at), desc(drillStringConfigurations.id))
    .limit(input.page_size + 1)
    .offset((input.page - 1) * input.page_size);
}

export async function findById(wellId: string, configurationId: string, executor: DB | Transaction = db) {
  const [record] = await executor.select().from(drillStringConfigurations).where(and(
    eq(drillStringConfigurations.well_id, wellId),
    eq(drillStringConfigurations.id, configurationId),
  )).limit(1);
  return record;
}

export async function findByIdForUpdate(wellId: string, configurationId: string, tx: Transaction) {
  const [record] = await tx.select().from(drillStringConfigurations).where(and(
    eq(drillStringConfigurations.well_id, wellId),
    eq(drillStringConfigurations.id, configurationId),
  )).limit(1).for("update");
  return record;
}

export async function findSuccessor(configurationId: string, tx: DB | Transaction) {
  const [record] = await tx.select({ id: drillStringConfigurations.id })
    .from(drillStringConfigurations)
    .where(eq(drillStringConfigurations.supersedes_id, configurationId)).limit(1);
  return record;
}

export function findComponents(configurationId: string, executor: DB | Transaction) {
  return executor.select().from(drillStringComponents)
    .where(eq(drillStringComponents.configuration_id, configurationId))
    .orderBy(asc(drillStringComponents.position));
}

export async function findBit(configurationId: string, executor: DB | Transaction) {
  const [bit] = await executor.select().from(drillStringBitDetails)
    .where(eq(drillStringBitDetails.configuration_id, configurationId)).limit(1);
  if (!bit) return null;
  const nozzles = await executor.select().from(drillStringBitNozzles)
    .where(eq(drillStringBitNozzles.bit_id, bit.id))
    .orderBy(asc(drillStringBitNozzles.size_32nd_inch));
  return { ...bit, nozzles };
}

export async function createConfiguration(
  wellId: string,
  input: DrillStringCreate,
  revision: number,
  supersedesId: string | null,
  tx: Transaction,
) {
  const [record] = await tx.insert(drillStringConfigurations).values({
    well_id: wellId,
    name: input.name,
    description: input.description,
    reference_length_m: input.reference_length_m,
    downhole_pressure_loss_psi: input.downhole_pressure_loss_psi,
    revision,
    supersedes_id: supersedesId,
  }).returning();
  if (!record) throw new Error("Configuration insertion returned no record.");
  return record;
}

export async function createComponents(configurationId: string, components: DrillStringCreate["components"], tx: Transaction) {
  await tx.insert(drillStringComponents).values(components.map((component, index) => ({
    ...component,
    configuration_id: configurationId,
    position: index + 1,
  })));
}

export async function createBit(configurationId: string, input: NonNullable<DrillStringCreate["bit"]>, tx: Transaction) {
  const { nozzles, ...fields } = input;
  const [bit] = await tx.insert(drillStringBitDetails).values({
    ...fields,
    configuration_id: configurationId,
  }).returning();
  if (!bit) throw new Error("Bit insertion returned no record.");
  if (nozzles.length > 0) {
    await tx.insert(drillStringBitNozzles).values(nozzles.map((nozzle) => ({
      ...nozzle,
      bit_id: bit.id,
    })));
  }
}
