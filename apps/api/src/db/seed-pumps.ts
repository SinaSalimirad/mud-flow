import { type PumpConfigurationCreate, pumpConfigurationCreateSchema } from "validation";
import { DomainError } from "../lib/errors/domain-error";
import { createItems } from "../modules/pumps/pump.query";
import { requireWritableWell } from "../modules/wellbore/wellbore.service-helpers";
import { db, type Transaction } from "./index";
import { pumpConfigurations } from "./schema";
import { demoWellId } from "./seed-data";

const initialId = "d3500000-0000-4000-8000-000000000040";
const revisionId = "d3500000-0000-4000-8000-000000000041";
const duplexId = "d3500000-0000-4000-8000-000000000042";
const hydraulicId = "d3500000-0000-4000-8000-000000000043";

// Fictional configurations inspired by the dimensions in PEquip, not historical field records.
const initial = pumpConfigurationCreateSchema.parse({
  name: "Demo triplex circulation",
  description: "Equipment is known; operating conditions are unrecorded.",
  standpipe_pressure_psi: null,
  pumps: [6, 6, 6.5].map((liner, index) => ({
    name: `Pump ${index + 1}`,
    model: "Demo FH 1500",
    pump_type: "triplex",
    stroke_length_inch: 12,
    liner_diameter_inch: liner,
    rod_diameter_inch: null,
    efficiency_pct: 95,
    operating_state: "unknown",
    strokes_per_minute: null,
    measured_output_gal_per_stroke: null,
  })),
});

const revision = pumpConfigurationCreateSchema.parse({
  ...initial,
  description: "Illustrative circulation with two running pumps and a third explicitly stopped.",
  standpipe_pressure_psi: 1062,
  pumps: initial.pumps.map((pump, index) => ({
    ...pump,
    operating_state: index === 2 ? "stopped" : "running",
    strokes_per_minute: index === 0 ? 36 : index === 1 ? 35 : 0,
  })),
});

const duplex = pumpConfigurationCreateSchema.parse({
  name: "Demo duplex output",
  description: "Fictional double-acting geometry and a separate measured-output example.",
  standpipe_pressure_psi: null,
  pumps: [
    {
      name: "Duplex A", model: "Demo double-acting", pump_type: "duplex",
      stroke_length_inch: 12, liner_diameter_inch: 6, rod_diameter_inch: 2,
      efficiency_pct: 90, operating_state: "running", strokes_per_minute: 30,
      measured_output_gal_per_stroke: null,
    },
    {
      name: "Duplex B", model: "Demo measured output", pump_type: "duplex",
      stroke_length_inch: 12, liner_diameter_inch: 6, rod_diameter_inch: null,
      efficiency_pct: 90, operating_state: "running", strokes_per_minute: 20,
      measured_output_gal_per_stroke: 4.2,
    },
  ],
});

// Low-flow arithmetic fixture, not a recommendation for operating a mud pump.
const hydraulic = pumpConfigurationCreateSchema.parse({
  ...initial,
  name: "Demo hydraulic low-flow scenario",
  description: "Fictional nominal low flow selected to demonstrate the laminar correlation.",
  standpipe_pressure_psi: null,
  pumps: initial.pumps.map((pump, index) => ({
    ...pump,
    operating_state: index === 0 ? "running" : "stopped",
    strokes_per_minute: index === 0 ? 5 : 0,
  })),
});

async function insertFixture(tx: Transaction, id: string, input: PumpConfigurationCreate, revision: number, supersedesId: string | null) {
  const created = await tx.insert(pumpConfigurations).values({
    id, well_id: demoWellId, name: input.name, description: input.description,
    standpipe_pressure_psi: input.standpipe_pressure_psi, revision, supersedes_id: supersedesId,
  }).onConflictDoNothing({ target: pumpConfigurations.id }).returning({ id: pumpConfigurations.id });
  if (!created.length) return false;
  await createItems(id, input.pumps, tx);
  return true;
}

export async function seedPumps() {
  try {
    return await db.transaction(async (tx) => {
      await requireWritableWell(demoWellId, tx);
      let count = 0;
      if (await insertFixture(tx, initialId, initial, 1, null)) {
        if (!await insertFixture(tx, revisionId, revision, 2, initialId))
          throw new Error("Demo pump revision ID exists without its initial snapshot.");
        count += 2;
      }
      if (await insertFixture(tx, duplexId, duplex, 1, null)) count++;
      if (await insertFixture(tx, hydraulicId, hydraulic, 1, null)) count++;
      return count;
    });
  } catch (error) {
    if (error instanceof DomainError && ["WELL_ARCHIVED", "PROJECT_ARCHIVED", "WELL_NOT_FOUND", "PROJECT_NOT_FOUND"].includes(error.code)) {
      console.log("Pump demo skipped: DEMO-01 or its project is unavailable.");
      return 0;
    }
    throw error;
  }
}
