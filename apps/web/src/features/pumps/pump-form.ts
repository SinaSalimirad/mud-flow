import { type PumpConfiguration, type PumpData, pumpConfigurationCreateSchema } from "validation";

type NumericField = "stroke_length_inch" | "liner_diameter_inch" | "rod_diameter_inch" |
  "efficiency_pct" | "strokes_per_minute" | "measured_output_gal_per_stroke";
export type PumpDraft = Omit<PumpData, NumericField> & Record<NumericField, string> & { key: string };
export type PumpConfigurationDraft = {
  name: string;
  description: string;
  standpipe_pressure_psi: string;
  pumps: PumpDraft[];
};

let nextKey = 0;
function key() {
  nextKey += 1;
  return String(nextKey);
}
const text = (value: number | string | null | undefined) => value == null ? "" : String(value);

export function blankPump(): PumpDraft {
  return {
    key: key(),
    name: "",
    model: "",
    pump_type: "triplex",
    stroke_length_inch: "",
    liner_diameter_inch: "",
    rod_diameter_inch: "",
    efficiency_pct: "",
    operating_state: "unknown",
    strokes_per_minute: "",
    measured_output_gal_per_stroke: "",
  };
}

export function initialPumpDraft(snapshot?: PumpConfiguration): PumpConfigurationDraft {
  return {
    name: snapshot?.name ?? "",
    description: snapshot?.description ?? "",
    standpipe_pressure_psi: text(snapshot?.standpipe_pressure_psi),
    pumps: snapshot ? snapshot.pumps.map((pump) => ({
      ...pump,
      key: key(),
      stroke_length_inch: text(pump.stroke_length_inch),
      liner_diameter_inch: text(pump.liner_diameter_inch),
      rod_diameter_inch: text(pump.rod_diameter_inch),
      efficiency_pct: text(pump.efficiency_pct),
      strokes_per_minute: text(pump.strokes_per_minute),
      measured_output_gal_per_stroke: text(pump.measured_output_gal_per_stroke),
    })) : [blankPump()],
  };
}

function numeric(value: string) {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return /^\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

export function parsePumpDraft(draft: PumpConfigurationDraft) {
  return pumpConfigurationCreateSchema.safeParse({
    name: draft.name,
    description: draft.description.trim() || null,
    standpipe_pressure_psi: numeric(draft.standpipe_pressure_psi),
    pumps: draft.pumps.map(({ key: _key, ...pump }) => ({
      ...pump,
      stroke_length_inch: numeric(pump.stroke_length_inch),
      liner_diameter_inch: numeric(pump.liner_diameter_inch),
      rod_diameter_inch: numeric(pump.rod_diameter_inch),
      efficiency_pct: numeric(pump.efficiency_pct),
      strokes_per_minute: numeric(pump.strokes_per_minute),
      measured_output_gal_per_stroke: numeric(pump.measured_output_gal_per_stroke),
    })),
  });
}
