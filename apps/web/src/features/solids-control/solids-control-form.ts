import { type SolidsControlConfiguration, type SolidsControlEquipment, solidsControlConfigurationCreateSchema } from "validation";

export type EquipmentDraft = Omit<SolidsControlEquipment, "manufacturer" | "model" | "screen_designation" | "usage" | "hours_used" | "previous_cumulative_hours"> & {
  key: string;
  manufacturer: string;
  model: string;
  screen_designation: string;
  usage: string;
  hours_used: string;
  previous_cumulative_hours: string;
};

export type SolidsControlConfigurationDraft = {
  name: string;
  description: string;
  equipment: EquipmentDraft[];
};

let nextKey = 0;
function key() {
  nextKey += 1;
  return String(nextKey);
}

export function blankEquipment(): EquipmentDraft {
  return {
    key: key(), name: "", equipment_type: "shaker", manufacturer: "",
    model: "", screen_designation: "", screen_basis: "unknown", usage: "",
    hours_used: "", previous_cumulative_hours: "",
  };
}

export function initialEquipmentDraft(snapshot?: SolidsControlConfiguration): SolidsControlConfigurationDraft {
  return {
    name: snapshot?.name ?? "",
    description: snapshot?.description ?? "",
    equipment: snapshot ? snapshot.equipment.map((item) => ({
      ...item, key: key(),
      manufacturer: item.manufacturer ?? "", model: item.model ?? "",
      screen_designation: item.screen_designation ?? "", usage: item.usage ?? "",
      hours_used: item.hours_used === null ? "" : String(item.hours_used),
      previous_cumulative_hours: item.previous_cumulative_hours === null ? "" : String(item.previous_cumulative_hours),
    })) : [blankEquipment()],
  };
}

function numeric(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

export function parseEquipmentDraft(draft: SolidsControlConfigurationDraft) {
  return solidsControlConfigurationCreateSchema.safeParse({
    name: draft.name,
    description: draft.description.trim() || null,
    equipment: draft.equipment.map(({ key: _key, ...item }) => ({
      ...item,
      manufacturer: item.manufacturer.trim() || null,
      model: item.model.trim() || null,
      screen_designation: item.screen_designation.trim() || null,
      usage: item.usage.trim() || null,
      hours_used: numeric(item.hours_used),
      previous_cumulative_hours: numeric(item.previous_cumulative_hours),
    })),
  });
}
