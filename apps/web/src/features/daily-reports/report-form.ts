import { type DailyReportPayload, type ReportVolume, dailyReportCreateSchema, reportVolumeFields } from "validation";

export type OperationDraft = { key: string; activity: string; hours: string; note: string };
export type ReportDraft = Omit<DailyReportPayload, "bit_depth_m" | "hole_td_m" | "tvd_m" | "drilled_m" | "surface_loss_psi" | "hydraulic_sample_position" | "volume" | "operations"> &
  Record<"bit_depth_m" | "hole_td_m" | "tvd_m" | "drilled_m" | "surface_loss_psi" | "hydraulic_sample_position", string> & { volume: Record<keyof ReportVolume, string>; operations: OperationDraft[] };
let nextKey = 0;
export function blankOperation(): OperationDraft {
  nextKey += 1;
  return { key: String(nextKey), activity: "", hours: "", note: "" };
}
const text = (value: number | null | undefined) => value == null ? "" : String(value);
export function createDraft(payload?: DailyReportPayload): ReportDraft {
  return {
    operator: payload?.operator ?? "", contractor: payload?.contractor ?? "", engineer: payload?.engineer ?? "",
    current_activity: payload?.current_activity ?? "", drilling_remarks: payload?.drilling_remarks ?? "",
    fluid_remarks: payload?.fluid_remarks ?? "", next_plan: payload?.next_plan ?? "",
    section_id: payload?.section_id ?? null, drill_string_id: payload?.drill_string_id ?? null,
    pump_configuration_id: payload?.pump_configuration_id ?? null, mud_property_configuration_id: payload?.mud_property_configuration_id ?? null,
    mud_pit_configuration_id: payload?.mud_pit_configuration_id ?? null, solids_control_configuration_id: payload?.solids_control_configuration_id ?? null,
    bit_model: payload?.bit_model ?? "unknown",
    bit_depth_m: text(payload?.bit_depth_m),
    hole_td_m: text(payload?.hole_td_m),
    tvd_m: text(payload?.tvd_m),
    drilled_m: text(payload?.drilled_m),
    surface_loss_psi: text(payload?.surface_loss_psi),
    hydraulic_sample_position: text(payload?.hydraulic_sample_position),
    operations: payload?.operations.map((row) => ({ ...blankOperation(), activity: row.activity, hours: text(row.hours), note: row.note })) ?? [],
    volume: {
      start_bbl: text(payload?.volume.start_bbl),
      chemical_bbl: text(payload?.volume.chemical_bbl),
      water_bbl: text(payload?.volume.water_bbl),
      diesel_bbl: text(payload?.volume.diesel_bbl),
      received_bbl: text(payload?.volume.received_bbl),
      returned_bbl: text(payload?.volume.returned_bbl),
      dumped_bbl: text(payload?.volume.dumped_bbl),
      shakers_bbl: text(payload?.volume.shakers_bbl),
      evaporation_bbl: text(payload?.volume.evaporation_bbl),
      centrifuge_bbl: text(payload?.volume.centrifuge_bbl),
      trip_loss_bbl: text(payload?.volume.trip_loss_bbl),
      desander_desilter_bbl: text(payload?.volume.desander_desilter_bbl),
      pit_cleaning_bbl: text(payload?.volume.pit_cleaning_bbl),
      other_bbl: text(payload?.volume.other_bbl),
      formation_bbl: text(payload?.volume.formation_bbl),
      left_in_hole_bbl: text(payload?.volume.left_in_hole_bbl),
      end_surface_mud_bbl: text(payload?.volume.end_surface_mud_bbl),
      end_downhole_mud_bbl: text(payload?.volume.end_downhole_mud_bbl),
    },
  };
}

function numeric(value: string) {
  if (!value.trim()) return null;
  return /^\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : Number.NaN;
}

export function parseReportDraft(date: string, reportNo: string, draft: ReportDraft) {
  return dailyReportCreateSchema.safeParse({
    report_date: date, report_no: numeric(reportNo),
    payload: {
      ...draft,
      bit_depth_m: numeric(draft.bit_depth_m),
      hole_td_m: numeric(draft.hole_td_m),
      tvd_m: numeric(draft.tvd_m),
      drilled_m: numeric(draft.drilled_m),
      surface_loss_psi: numeric(draft.surface_loss_psi),
      hydraulic_sample_position: numeric(draft.hydraulic_sample_position),
      volume: Object.fromEntries(reportVolumeFields.map((key) => [key, numeric(draft.volume[key])])),
      operations: draft.operations.map(({ key: _key, ...row }) => ({ ...row, hours: numeric(row.hours) })),
    },
  });
}
export const volumeLabels: Record<keyof ReportVolume, string> = {
  start_bbl: "Start volume", chemical_bbl: "Chemical volume", water_bbl: "Water added", diesel_bbl: "Diesel added",
  received_bbl: "Received", returned_bbl: "Returned", dumped_bbl: "Dumped", shakers_bbl: "Shakers",
  evaporation_bbl: "Evaporation", centrifuge_bbl: "Centrifuge / Super Clone", trip_loss_bbl: "Trip loss",
  desander_desilter_bbl: "Desander & desilter", pit_cleaning_bbl: "Pit cleaning", other_bbl: "Other",
  formation_bbl: "Formation", left_in_hole_bbl: "Left in hole", end_surface_mud_bbl: "Observed end surface mud",
  end_downhole_mud_bbl: "Observed end downhole mud",
};
