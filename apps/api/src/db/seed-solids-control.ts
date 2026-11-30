import { type SolidsControlConfigurationCreate, solidsControlConfigurationCreateSchema } from "validation";
import { DomainError } from "../lib/errors/domain-error";
import { createItems } from "../modules/solids-control/solids-control.query";
import { requireWritableWell } from "../modules/wellbore/wellbore.service-helpers";
import { db, type Transaction } from "./index";
import { solidsControlConfigurations } from "./schema";
import { demoWellId } from "./seed-data";

const initialId = "d3500000-0000-4000-8000-000000000050";
const revisionId = "d3500000-0000-4000-8000-000000000051";
const mixedId = "d3500000-0000-4000-8000-000000000052";

// Fictional development fixtures inspired by the source screen patterns.
const initial = solidsControlConfigurationCreateSchema.parse({
  name: "Demo shaker configuration",
  description: "Three shakers with an unconfirmed screen designation basis. Daily usage is unknown.",
  equipment: [1, 2, 3].map((number) => ({
    name: `Shaker #${number}`, equipment_type: "shaker", manufacturer: "Swaco",
    model: null, screen_designation: "170/170/170/170", screen_basis: "unknown",
    usage: null, hours_used: null, previous_cumulative_hours: null,
  })),
});
const revision = solidsControlConfigurationCreateSchema.parse({
  ...initial,
  description: "Illustrative screen change and partial usage record. Baselines are fictional.",
  equipment: initial.equipment.map((item, index) => ({
    ...item,
    screen_designation: [140, 170, 120].map((size) => Array(4).fill(size).join("/"))[index],
    hours_used: index === 0 ? null : 4.5,
    previous_cumulative_hours: index === 0 ? null : 24,
  })),
});
const mixed = solidsControlConfigurationCreateSchema.parse({
  name: "Demo mixed equipment",
  description: "Fictional complete usage record, not field data.",
  equipment: [
    { name: "Mud cleaner #1", equipment_type: "mud-cleaner", manufacturer: null, model: null, screen_designation: null, screen_basis: "unknown", usage: "Circulation", hours_used: 8, previous_cumulative_hours: 16 },
    { name: "Centrifuge #1", equipment_type: "centrifuge", manufacturer: null, model: null, screen_designation: null, screen_basis: "unknown", usage: "Standby", hours_used: 0, previous_cumulative_hours: 24 },
  ],
});

async function insertFixture(tx: Transaction, id: string, input: SolidsControlConfigurationCreate, revision: number, supersedesId: string | null) {
  const created = await tx.insert(solidsControlConfigurations).values({
    id, well_id: demoWellId, name: input.name, description: input.description,
    revision, supersedes_id: supersedesId,
  }).onConflictDoNothing({ target: solidsControlConfigurations.id }).returning({ id: solidsControlConfigurations.id });
  if (!created.length) return false;
  await createItems(id, input.equipment, tx);
  return true;
}

export async function seedSolidsControl() {
  try {
    return await db.transaction(async (tx) => {
      await requireWritableWell(demoWellId, tx);
      let count = 0;
      if (await insertFixture(tx, initialId, initial, 1, null)) {
        if (!await insertFixture(tx, revisionId, revision, 2, initialId))
          throw new Error("Demo solids control revision ID exists without its initial snapshot.");
        count += 2;
      }
      if (await insertFixture(tx, mixedId, mixed, 1, null)) count++;
      return count;
    });
  } catch (error) {
    if (error instanceof DomainError && ["WELL_ARCHIVED", "PROJECT_ARCHIVED", "WELL_NOT_FOUND", "PROJECT_NOT_FOUND"].includes(error.code)) {
      console.log("Solids control demo skipped: DEMO-01 or its project is unavailable.");
      return 0;
    }
    throw error;
  }
}
