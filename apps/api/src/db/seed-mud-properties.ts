import { type MudPropertyConfigurationCreate, mudPropertyConfigurationCreateSchema } from "validation";
import { DomainError } from "../lib/errors/domain-error";
import { createItems } from "../modules/mud-properties/mud-property.query";
import { requireWritableWell } from "../modules/wellbore/wellbore.service-helpers";
import { db, type Transaction } from "./index";
import { mudPropertyConfigurations } from "./schema";
import { demoWellId } from "./seed-data";

const initialId = "d3500000-0000-4000-8000-000000000070";
const revisionId = "d3500000-0000-4000-8000-000000000071";
const obmId = "d3500000-0000-4000-8000-000000000072";

// Fictional development records inspired by the readings in DMR; not imported field records.
const unknownReadings = {
  sample_time: null, sample_from: null, fluid_name: null, flowline_temp_note: null, remarks: null,
  depth_md_m: null,
  tvd_m: null,
  flowline_temp_f: null,
  mud_weight_pcf: null,
  mud_weight_temp_f: null,
  funnel_sec_per_qt: null,
  rheology_temp_f: null,
  rpm_600: null,
  rpm_300: null,
  rpm_200: null,
  rpm_100: null,
  rpm_6: null,
  rpm_3: null,
  gel_10s: null,
  gel_10m: null,
  gel_30m: null,
  api_fluid_loss_ml: null,
  hthp_fluid_loss_ml: null,
  hthp_pressure_psi: null,
  api_cake_32nd_in: null,
  hthp_cake_32nd_in: null,
  hthp_temp_f: null,
  oil_pct: null,
  water_pct: null,
  retort_solids_pct: null,
  sand_pct: null,
  glycol_pct: null,
  nacl_wt_pct: null,
  kcl_wt_pct: null,
  cacl2_wt_pct: null,
  ph: null,
  ph_temp_f: null,
  mbt_lb_bbl: null,
  pm_ml: null,
  pf_ml: null,
  mf_ml: null,
  chloride_mg_l: null,
  hardness_mg_l: null,
  calcium_mg_l: null,
  nacl_lb_bbl: null,
  kcl_lb_bbl: null,
  cacl2_lb_bbl: null,
  electrical_stability_v: null,
  lime_lb_bbl: null,
};
const initial = mudPropertyConfigurationCreateSchema.parse({
  name: "Demo WBM laboratory samples",
  description: "Three illustrative readings patterned after DMR-009; calendar date is fictional.",
  samples: [
    { ...unknownReadings, name: "Sample 1", sample_date: "2026-07-01", sample_time: "17:00",
      fluid_type: "wbm", fluid_name: "Salt Saturate Mud", sample_from: "Flow Line",
      depth_md_m: 2257, flowline_temp_f: 104, mud_weight_pcf: 130, funnel_sec_per_qt: 42, rheology_temp_f: 120,
      rpm_600: 82, rpm_300: 48, rpm_200: 36, rpm_100: 22, rpm_6: 4, rpm_3: 3,
      gel_10s: 3, gel_10m: 4, api_fluid_loss_ml: 4.6, api_cake_32nd_in: 1,
      water_pct: 63, retort_solids_pct: 37, mbt_lb_bbl: 2.5, ph: 9.4, pm_ml: 0.5,
      pf_ml: 0.3, mf_ml: 0.7, chloride_mg_l: 181000, hardness_mg_l: 800, calcium_mg_l: 760,
      nacl_wt_pct: 25.1, nacl_lb_bbl: 104.4, remarks: "Reported solids is derived in the source workbook; oil reading is blank." },
    { ...unknownReadings, name: "Sample 2", sample_date: "2026-07-01", sample_time: "21:00",
      fluid_type: "wbm", fluid_name: "Salt Saturate Mud", sample_from: "Flow Line",
      depth_md_m: 2257, flowline_temp_f: 104, mud_weight_pcf: 130, funnel_sec_per_qt: 42, rheology_temp_f: 120,
      rpm_600: 75, rpm_300: 44, rpm_200: 30, rpm_100: 19, rpm_6: 4, rpm_3: 3,
      gel_10s: 3, gel_10m: 4, api_fluid_loss_ml: 4.6, api_cake_32nd_in: 1,
      water_pct: 63, retort_solids_pct: 37, ph: 9.4, chloride_mg_l: 181000 },
    { ...unknownReadings, name: "Sample 3", sample_date: "2026-07-01", sample_time: "24:00",
      fluid_type: "wbm", fluid_name: "Salt Saturate Mud", sample_from: "Flow Line",
      depth_md_m: 2263, flowline_temp_f: 104, mud_weight_pcf: 130, funnel_sec_per_qt: 42, rheology_temp_f: 120,
      rpm_600: 81, rpm_300: 47, rpm_200: 34, rpm_100: 21, rpm_6: 5, rpm_3: 4,
      gel_10s: 3, gel_10m: 4, api_fluid_loss_ml: 4.3, api_cake_32nd_in: 1,
      water_pct: 63, retort_solids_pct: 37, ph: 9.4, chloride_mg_l: 181000 },
  ],
});
const revision = mudPropertyConfigurationCreateSchema.parse({
  ...initial,
  description: "Fictional correction of sample 1; not a new reporting day.",
  samples: initial.samples.map((sample, index) => index === 0 ? { ...sample, remarks: "Reviewed reading; source basis unchanged." } : sample),
});
const obm = mudPropertyConfigurationCreateSchema.parse({
  name: "Demo OBM and brine readings",
  description: "Fictional examples for complete retort data and incomplete rheology.",
  samples: [
    { ...unknownReadings, name: "OBM sample", sample_date: "2026-07-02", sample_time: "09:00", fluid_type: "obm",
      sample_from: "Active", mud_weight_pcf: 105, rpm_600: 60, rpm_300: 38, rpm_6: 6, rpm_3: 5,
      oil_pct: 56, water_pct: 24, retort_solids_pct: 20, hthp_fluid_loss_ml: 3,
      hthp_temp_f: 250, hthp_pressure_psi: 500, electrical_stability_v: 400 },
    { ...unknownReadings, name: "Brine sample", sample_date: "2026-07-02", sample_time: "23:00", fluid_type: "brine",
      flowline_temp_note: "P.CH", mud_weight_pcf: 75, funnel_sec_per_qt: 27, ph: 10.3, chloride_mg_l: 188000 },
  ],
});

async function insertFixture(tx: Transaction, id: string, input: MudPropertyConfigurationCreate, revision: number, supersedesId: string | null) {
  const created = await tx.insert(mudPropertyConfigurations).values({
    id, well_id: demoWellId, name: input.name, description: input.description,
    revision, supersedes_id: supersedesId,
  }).onConflictDoNothing({ target: mudPropertyConfigurations.id }).returning({ id: mudPropertyConfigurations.id });
  if (!created.length) return false;
  await createItems(id, input.samples, tx);
  return true;
}

export async function seedMudProperties() {
  try {
    return await db.transaction(async (tx) => {
      await requireWritableWell(demoWellId, tx);
      let count = 0;
      if (await insertFixture(tx, initialId, initial, 1, null)) {
        if (!await insertFixture(tx, revisionId, revision, 2, initialId))
          throw new Error("Demo mud property revision ID exists without its initial snapshot.");
        count += 2;
      }
      if (await insertFixture(tx, obmId, obm, 1, null)) count++;
      return count;
    });
  } catch (error) {
    if (error instanceof DomainError && ["WELL_ARCHIVED", "PROJECT_ARCHIVED", "WELL_NOT_FOUND", "PROJECT_NOT_FOUND"].includes(error.code)) {
      console.log("Mud property demo skipped: DEMO-01 or its project is unavailable.");
      return 0;
    }
    throw error;
  }
}
