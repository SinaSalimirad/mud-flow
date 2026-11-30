import { type MudPropertyConfiguration, type MudPropertySample, mudPropertyConfigurationCreateSchema } from "validation";
import type { SampleNumericField } from "./mud-property-fields.data";

export type SampleDraft = Omit<MudPropertySample, SampleNumericField | "sample_time" | "sample_from" | "fluid_name" | "flowline_temp_note" | "remarks"> &
  Record<SampleNumericField, string> & { key: string; sample_time: string; sample_from: string; fluid_name: string; flowline_temp_note: string; remarks: string; };
export type MudPropertyConfigurationDraft = { name: string; description: string; samples: SampleDraft[] };

let nextKey = 0;
function key() { nextKey += 1; return String(nextKey); }
const text = (value: number | null | undefined) => value == null ? "" : String(value);

export function blankSample(): SampleDraft {
  return {
    key: key(), name: "", sample_date: "", fluid_type: "wbm",
    sample_time: "",
    sample_from: "",
    fluid_name: "",
    flowline_temp_note: "",
    remarks: "",
    depth_md_m: "",
    tvd_m: "",
    flowline_temp_f: "",
    mud_weight_pcf: "",
    mud_weight_temp_f: "",
    funnel_sec_per_qt: "",
    rheology_temp_f: "",
    rpm_600: "",
    rpm_300: "",
    rpm_200: "",
    rpm_100: "",
    rpm_6: "",
    rpm_3: "",
    gel_10s: "",
    gel_10m: "",
    gel_30m: "",
    api_fluid_loss_ml: "",
    hthp_fluid_loss_ml: "",
    hthp_pressure_psi: "",
    hthp_temp_f: "",
    api_cake_32nd_in: "",
    hthp_cake_32nd_in: "",
    oil_pct: "",
    water_pct: "",
    retort_solids_pct: "",
    sand_pct: "",
    glycol_pct: "",
    mbt_lb_bbl: "",
    ph: "",
    ph_temp_f: "",
    pm_ml: "",
    pf_ml: "",
    mf_ml: "",
    chloride_mg_l: "",
    hardness_mg_l: "",
    calcium_mg_l: "",
    nacl_wt_pct: "",
    nacl_lb_bbl: "",
    kcl_wt_pct: "",
    kcl_lb_bbl: "",
    cacl2_wt_pct: "",
    cacl2_lb_bbl: "",
    electrical_stability_v: "",
    lime_lb_bbl: "",
  };
}

function sampleDraft(sample: MudPropertySample): SampleDraft {
  return {
    ...sample, key: key(),
    sample_time: sample.sample_time ?? "",
    sample_from: sample.sample_from ?? "",
    fluid_name: sample.fluid_name ?? "",
    flowline_temp_note: sample.flowline_temp_note ?? "",
    remarks: sample.remarks ?? "",
    depth_md_m: text(sample.depth_md_m),
    tvd_m: text(sample.tvd_m),
    flowline_temp_f: text(sample.flowline_temp_f),
    mud_weight_pcf: text(sample.mud_weight_pcf),
    mud_weight_temp_f: text(sample.mud_weight_temp_f),
    funnel_sec_per_qt: text(sample.funnel_sec_per_qt),
    rheology_temp_f: text(sample.rheology_temp_f),
    rpm_600: text(sample.rpm_600),
    rpm_300: text(sample.rpm_300),
    rpm_200: text(sample.rpm_200),
    rpm_100: text(sample.rpm_100),
    rpm_6: text(sample.rpm_6),
    rpm_3: text(sample.rpm_3),
    gel_10s: text(sample.gel_10s),
    gel_10m: text(sample.gel_10m),
    gel_30m: text(sample.gel_30m),
    api_fluid_loss_ml: text(sample.api_fluid_loss_ml),
    hthp_fluid_loss_ml: text(sample.hthp_fluid_loss_ml),
    hthp_pressure_psi: text(sample.hthp_pressure_psi),
    hthp_temp_f: text(sample.hthp_temp_f),
    api_cake_32nd_in: text(sample.api_cake_32nd_in),
    hthp_cake_32nd_in: text(sample.hthp_cake_32nd_in),
    oil_pct: text(sample.oil_pct),
    water_pct: text(sample.water_pct),
    retort_solids_pct: text(sample.retort_solids_pct),
    sand_pct: text(sample.sand_pct),
    glycol_pct: text(sample.glycol_pct),
    mbt_lb_bbl: text(sample.mbt_lb_bbl),
    ph: text(sample.ph),
    ph_temp_f: text(sample.ph_temp_f),
    pm_ml: text(sample.pm_ml),
    pf_ml: text(sample.pf_ml),
    mf_ml: text(sample.mf_ml),
    chloride_mg_l: text(sample.chloride_mg_l),
    hardness_mg_l: text(sample.hardness_mg_l),
    calcium_mg_l: text(sample.calcium_mg_l),
    nacl_wt_pct: text(sample.nacl_wt_pct),
    nacl_lb_bbl: text(sample.nacl_lb_bbl),
    kcl_wt_pct: text(sample.kcl_wt_pct),
    kcl_lb_bbl: text(sample.kcl_lb_bbl),
    cacl2_wt_pct: text(sample.cacl2_wt_pct),
    cacl2_lb_bbl: text(sample.cacl2_lb_bbl),
    electrical_stability_v: text(sample.electrical_stability_v),
    lime_lb_bbl: text(sample.lime_lb_bbl),
  };
}

export function initialSampleDraft(snapshot?: MudPropertyConfiguration): MudPropertyConfigurationDraft {
  return {
    name: snapshot?.name ?? "",
    description: snapshot?.description ?? "",
    samples: snapshot ? snapshot.samples.map(sampleDraft) : [blankSample()],
  };
}

function numeric(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^-?\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

function sampleInput({ key: _key, ...sample }: SampleDraft) {
  return {
    ...sample,
    sample_time: sample.sample_time.trim() || null,
    sample_from: sample.sample_from.trim() || null,
    fluid_name: sample.fluid_name.trim() || null,
    flowline_temp_note: sample.flowline_temp_note.trim() || null,
    remarks: sample.remarks.trim() || null,
    depth_md_m: numeric(sample.depth_md_m),
    tvd_m: numeric(sample.tvd_m),
    flowline_temp_f: numeric(sample.flowline_temp_f),
    mud_weight_pcf: numeric(sample.mud_weight_pcf),
    mud_weight_temp_f: numeric(sample.mud_weight_temp_f),
    funnel_sec_per_qt: numeric(sample.funnel_sec_per_qt),
    rheology_temp_f: numeric(sample.rheology_temp_f),
    rpm_600: numeric(sample.rpm_600),
    rpm_300: numeric(sample.rpm_300),
    rpm_200: numeric(sample.rpm_200),
    rpm_100: numeric(sample.rpm_100),
    rpm_6: numeric(sample.rpm_6),
    rpm_3: numeric(sample.rpm_3),
    gel_10s: numeric(sample.gel_10s),
    gel_10m: numeric(sample.gel_10m),
    gel_30m: numeric(sample.gel_30m),
    api_fluid_loss_ml: numeric(sample.api_fluid_loss_ml),
    hthp_fluid_loss_ml: numeric(sample.hthp_fluid_loss_ml),
    hthp_pressure_psi: numeric(sample.hthp_pressure_psi),
    hthp_temp_f: numeric(sample.hthp_temp_f),
    api_cake_32nd_in: numeric(sample.api_cake_32nd_in),
    hthp_cake_32nd_in: numeric(sample.hthp_cake_32nd_in),
    oil_pct: numeric(sample.oil_pct),
    water_pct: numeric(sample.water_pct),
    retort_solids_pct: numeric(sample.retort_solids_pct),
    sand_pct: numeric(sample.sand_pct),
    glycol_pct: numeric(sample.glycol_pct),
    mbt_lb_bbl: numeric(sample.mbt_lb_bbl),
    ph: numeric(sample.ph),
    ph_temp_f: numeric(sample.ph_temp_f),
    pm_ml: numeric(sample.pm_ml),
    pf_ml: numeric(sample.pf_ml),
    mf_ml: numeric(sample.mf_ml),
    chloride_mg_l: numeric(sample.chloride_mg_l),
    hardness_mg_l: numeric(sample.hardness_mg_l),
    calcium_mg_l: numeric(sample.calcium_mg_l),
    nacl_wt_pct: numeric(sample.nacl_wt_pct),
    nacl_lb_bbl: numeric(sample.nacl_lb_bbl),
    kcl_wt_pct: numeric(sample.kcl_wt_pct),
    kcl_lb_bbl: numeric(sample.kcl_lb_bbl),
    cacl2_wt_pct: numeric(sample.cacl2_wt_pct),
    cacl2_lb_bbl: numeric(sample.cacl2_lb_bbl),
    electrical_stability_v: numeric(sample.electrical_stability_v),
    lime_lb_bbl: numeric(sample.lime_lb_bbl),
  };
}

export function parseSampleDraft(draft: MudPropertyConfigurationDraft) {
  return mudPropertyConfigurationCreateSchema.safeParse({
    name: draft.name,
    description: draft.description.trim() || null,
    samples: draft.samples.map(sampleInput),
  });
}
