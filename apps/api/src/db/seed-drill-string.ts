import { drillStringCreateSchema, type DrillStringCreate } from "validation";
import { DomainError } from "../lib/errors/domain-error";
import { createBit, createComponents } from "../modules/drill-string/drill-string.query";
import { requireWritableWell } from "../modules/wellbore/wellbore.service-helpers";
import { db, type Transaction } from "./index";
import { drillStringConfigurations } from "./schema";
import { demoWellId } from "./seed-data";

const initialId = "d3500000-0000-4000-8000-000000000030";
const revisionId = "d3500000-0000-4000-8000-000000000031";
const hydraulicId = "d3500000-0000-4000-8000-000000000032";

// Fictional examples for demonstrating the UI; not field measurements or operational designs.
const initial = drillStringCreateSchema.parse({
  name: "Demo tubular assembly",
  description: "Illustrative uniform tubular model. The full 4200 m string is modeled without a bit body.",
  reference_length_m: 4200,
  downhole_pressure_loss_psi: null,
  components: [
    { name: "5 in drill pipe", tool_type: "drill-pipe", is_bha: false, length_mode: "remainder", length_m: null, geometry_mode: "uniform-tubular", outer_diameter_inch: 5, inner_diameter_inch: 4.276 },
    { name: "5 in HWDP", tool_type: "heavy-weight-drill-pipe", is_bha: true, length_mode: "fixed", length_m: 180, geometry_mode: "uniform-tubular", outer_diameter_inch: 5, inner_diameter_inch: 3 },
    { name: "4.75 in drill collars", tool_type: "drill-collar", is_bha: true, length_mode: "fixed", length_m: 90, geometry_mode: "uniform-tubular", outer_diameter_inch: 4.75, inner_diameter_inch: 2.25 },
  ],
  bit: null,
});

const revision = drillStringCreateSchema.parse({
  ...initial,
  description: "Illustrative revision with an unmodeled motor and bit. Whole-string volumes are intentionally unknown.",
  downhole_pressure_loss_psi: 220,
  components: [
    ...initial.components,
    { name: "Demo motor", tool_type: "mud-motor", is_bha: true, length_mode: "fixed", length_m: 9, geometry_mode: "unmodeled", outer_diameter_inch: 4.75, inner_diameter_inch: null },
    { name: "Demo PDC bit", tool_type: "bit", is_bha: true, length_mode: "fixed", length_m: 0.3, geometry_mode: "unmodeled", outer_diameter_inch: 6.125, inner_diameter_inch: null },
  ],
  bit: {
    bit_type: "PDC",
    bit_size_inch: 6.125,
    manufacturer: null,
    known_tfa_in2: null,
    nozzles: [{ size_32nd_inch: 12, quantity: 3 }, { size_32nd_inch: 13, quantity: 2 }],
  },
});

// Idealized continuous tubular path; nozzle details are modeled at its terminal boundary.
const hydraulic = drillStringCreateSchema.parse({
  ...initial,
  name: "Demo idealized hydraulic string",
  description: "Fictional uniform tubular path with a terminal nozzle boundary, not a physical BHA design.",
  downhole_pressure_loss_psi: 0,
  bit: {
    bit_type: "PDC",
    bit_size_inch: 6.125,
    manufacturer: null,
    known_tfa_in2: null,
    nozzles: [{ size_32nd_inch: 12, quantity: 3 }, { size_32nd_inch: 13, quantity: 2 }],
  },
});

async function insertFixture(tx: Transaction, id: string, input: DrillStringCreate, version: number, predecessor: string | null) {
  const created = await tx.insert(drillStringConfigurations).values({
    id,
    well_id: demoWellId,
    name: input.name,
    description: input.description,
    reference_length_m: input.reference_length_m,
    downhole_pressure_loss_psi: input.downhole_pressure_loss_psi,
    revision: version,
    supersedes_id: predecessor,
  }).onConflictDoNothing({ target: drillStringConfigurations.id }).returning({ id: drillStringConfigurations.id });
  if (!created.length) return false;
  await createComponents(id, input.components, tx);
  if (input.bit) await createBit(id, input.bit, tx);
  return true;
}

export async function seedDrillString() {
  try {
    return await db.transaction(async (tx) => {
      await requireWritableWell(demoWellId, tx);
      // An independent marker makes this additive to old demo seeds; never overwrite a saved chain.
      let count = 0;
      if (await insertFixture(tx, initialId, initial, 1, null)) {
        if (!await insertFixture(tx, revisionId, revision, 2, initialId))
          throw new Error("The demo revision ID already exists without its initial configuration.");
        count += 2;
      }
      if (await insertFixture(tx, hydraulicId, hydraulic, 1, null)) count++;
      return count;
    });
  } catch (error) {
    if (error instanceof DomainError && ["WELL_ARCHIVED", "PROJECT_ARCHIVED", "WELL_NOT_FOUND", "PROJECT_NOT_FOUND"].includes(error.code)) {
      console.log("Drill string demo skipped: DEMO-01 or its project is unavailable.");
      return 0;
    }
    throw error;
  }
}
