import { type DrillString, type DrillStringCreate, drillStringCreateSchema } from "validation";

type Component = DrillStringCreate["components"][number];
type Bit = NonNullable<DrillStringCreate["bit"]>;

export type ComponentDraft = Omit<Component, "length_m" | "outer_diameter_inch" | "inner_diameter_inch"> & {
  key: string;
  length_m: string;
  outer_diameter_inch: string;
  inner_diameter_inch: string;
};
type NozzleDraft = { key: string; size_32nd_inch: string; quantity: string };
type BitDraft = {
  bit_type: string;
  bit_size_inch: string;
  manufacturer: string;
  known_tfa_in2: string;
  nozzles: NozzleDraft[];
};
export type ConfigurationDraft = {
  name: string;
  description: string;
  reference_length_m: string;
  downhole_pressure_loss_psi: string;
  components: ComponentDraft[];
  bit: BitDraft | null;
};

let draftKey = 0;
export function nextDraftKey() {
  draftKey += 1;
  return String(draftKey);
}

export function blankComponent(): ComponentDraft {
  return {
    key: nextDraftKey(),
    name: "",
    tool_type: "drill-pipe",
    is_bha: false,
    length_mode: "fixed",
    length_m: "",
    geometry_mode: "unmodeled",
    outer_diameter_inch: "",
    inner_diameter_inch: "",
  };
}
export function blankBit(): BitDraft {
  return { bit_type: "", bit_size_inch: "", manufacturer: "", known_tfa_in2: "", nozzles: [] };
}
const text = (value: number | string | null | undefined) => value == null ? "" : String(value);

function bitDraft(bit: Bit): BitDraft {
  return {
    bit_type: text(bit.bit_type),
    bit_size_inch: text(bit.bit_size_inch),
    manufacturer: text(bit.manufacturer),
    known_tfa_in2: text(bit.known_tfa_in2),
    nozzles: bit.nozzles.map((nozzle) => ({
      key: nextDraftKey(),
      size_32nd_inch: text(nozzle.size_32nd_inch),
      quantity: text(nozzle.quantity),
    })),
  };
}

export function initialDraft(snapshot?: DrillString): ConfigurationDraft {
  return {
    name: snapshot?.name ?? "",
    description: text(snapshot?.description),
    reference_length_m: text(snapshot?.reference_length_m),
    downhole_pressure_loss_psi: text(snapshot?.downhole_pressure_loss_psi),
    components: snapshot ? snapshot.components.map((component) => ({
      ...component, key: nextDraftKey(),
      length_m: text(component.length_m),
      outer_diameter_inch: text(component.outer_diameter_inch),
      inner_diameter_inch: text(component.inner_diameter_inch),
    })) : [blankComponent()],
    bit: snapshot?.bit ? bitDraft(snapshot.bit) : null,
  };
}

function numeric(value: string) {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return /^\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

export function parseDraft(draft: ConfigurationDraft) {
  const bit = draft.bit;
  return drillStringCreateSchema.safeParse({
    name: draft.name,
    description: draft.description.trim() || null,
    reference_length_m: numeric(draft.reference_length_m),
    downhole_pressure_loss_psi: numeric(draft.downhole_pressure_loss_psi),
    components: draft.components.map(({ key: _key, ...component }) => ({
      ...component,
      length_m: numeric(component.length_m),
      outer_diameter_inch: numeric(component.outer_diameter_inch),
      inner_diameter_inch: numeric(component.inner_diameter_inch),
    })),
    bit: bit ? {
      bit_type: bit.bit_type.trim() || null,
      bit_size_inch: numeric(bit.bit_size_inch),
      manufacturer: bit.manufacturer.trim() || null,
      known_tfa_in2: numeric(bit.known_tfa_in2),
      nozzles: bit.nozzles.map((nozzle) => ({
        size_32nd_inch: numeric(nozzle.size_32nd_inch),
        quantity: numeric(nozzle.quantity),
      })),
    } : null,
  });
}
