import { type MudPitConfigurationCreate, mudPitConfigurationCreateSchema } from "validation";
import { DomainError } from "../lib/errors/domain-error";
import { createItems } from "../modules/mud-pits/mud-pit.query";
import { requireWritableWell } from "../modules/wellbore/wellbore.service-helpers";
import { db, type Transaction } from "./index";
import { mudPitConfigurations } from "./schema";
import { demoWellId } from "./seed-data";

const initialId = "d3500000-0000-4000-8000-000000000060";
const revisionId = "d3500000-0000-4000-8000-000000000061";
const completeId = "d3500000-0000-4000-8000-000000000062";

// Development fixtures based on the eight-pit layout. No field reports are imported.
const initial = mudPitConfigurationCreateSchema.parse({
  name: "Demo surface inventory",
  description: "Illustrative configuration based on report 001. Blank source measurements remain unknown.",
  pits: [
    { name: "Suction 1", capacity_bbl: 480, pit_role: "unknown", volume_bbl: null, density_pcf: null, mud_type: "Salt Saturate Mud" },
    { name: "Suction 2", capacity_bbl: 480, pit_role: "active", volume_bbl: 150, density_pcf: 75, mud_type: "NaCl Brine" },
    { name: "Reserve 1", capacity_bbl: 210, pit_role: "unknown", volume_bbl: null, density_pcf: null, mud_type: null },
    { name: "Reserve 2", capacity_bbl: 140, pit_role: "unknown", volume_bbl: null, density_pcf: null, mud_type: null },
    { name: "Reserve 3", capacity_bbl: 140, pit_role: "unknown", volume_bbl: null, density_pcf: null, mud_type: null },
    { name: "Middle", capacity_bbl: 480, pit_role: "unknown", volume_bbl: null, density_pcf: null, mud_type: null },
    { name: "Desander", capacity_bbl: 210, pit_role: "active", volume_bbl: 30, density_pcf: 75, mud_type: "NaCl Brine" },
    { name: "Trip Tank", capacity_bbl: 100, pit_role: "unknown", volume_bbl: null, density_pcf: null, mud_type: null },
  ],
});
const revision = mudPitConfigurationCreateSchema.parse({
  ...initial,
  description: "Illustrative later configuration based on report 010. Two unmeasured pits and missing solution density remain unknown.",
  pits: [
    { ...initial.pits[0], pit_role: "active", volume_bbl: 267, density_pcf: 130 },
    { ...initial.pits[1], pit_role: "reserve", volume_bbl: 230 },
    { ...initial.pits[2], pit_role: "reserve", volume_bbl: 15, density_pcf: 130, mud_type: "Salt Saturate Mud" },
    { ...initial.pits[3], pit_role: "reserve", volume_bbl: 100, mud_type: "Solution" },
    { ...initial.pits[4], mud_type: "NaCl Brine" },
    { ...initial.pits[5], pit_role: "reserve", volume_bbl: 20, density_pcf: 130, mud_type: "Salt Saturate Mud" },
    { ...initial.pits[6], pit_role: "reserve", volume_bbl: 106, density_pcf: 102, mud_type: "Salt Mud" },
    initial.pits[7],
  ],
});
const complete = mudPitConfigurationCreateSchema.parse({
  name: "Demo complete inventory",
  description: "Fictional complete readings for verifying fill and grouped volume calculations.",
  pits: [
    { name: "Active 1", capacity_bbl: 480, pit_role: "active", volume_bbl: 300, density_pcf: 120, mud_type: "Demo WBM" },
    { name: "Reserve 1", capacity_bbl: 210, pit_role: "reserve", volume_bbl: 100, density_pcf: 120, mud_type: "Demo WBM" },
    { name: "Water tank", capacity_bbl: 100, pit_role: "not-mud", volume_bbl: 60, density_pcf: 62.4, mud_type: "Water" },
    { name: "Trip Tank", capacity_bbl: 100, pit_role: "unknown", volume_bbl: 0, density_pcf: null, mud_type: null },
  ],
});

async function insertFixture(tx: Transaction, id: string, input: MudPitConfigurationCreate, revision: number, supersedesId: string | null) {
  const created = await tx.insert(mudPitConfigurations).values({
    id, well_id: demoWellId, name: input.name, description: input.description,
    revision, supersedes_id: supersedesId,
  }).onConflictDoNothing({ target: mudPitConfigurations.id }).returning({ id: mudPitConfigurations.id });
  if (!created.length) return false;
  await createItems(id, input.pits, tx);
  return true;
}

export async function seedMudPits() {
  try {
    return await db.transaction(async (tx) => {
      await requireWritableWell(demoWellId, tx);
      let count = 0;
      if (await insertFixture(tx, initialId, initial, 1, null)) {
        if (!await insertFixture(tx, revisionId, revision, 2, initialId))
          throw new Error("Demo mud pit revision ID exists without its initial snapshot.");
        count += 2;
      }
      if (await insertFixture(tx, completeId, complete, 1, null)) count++;
      return count;
    });
  } catch (error) {
    if (error instanceof DomainError && ["WELL_ARCHIVED", "PROJECT_ARCHIVED", "WELL_NOT_FOUND", "PROJECT_NOT_FOUND"].includes(error.code)) {
      console.log("Mud pit demo skipped: DEMO-01 or its project is unavailable.");
      return 0;
    }
    throw error;
  }
}
