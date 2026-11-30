import { type MudPitConfiguration, type MudPitItem, mudPitConfigurationCreateSchema } from "validation";

export type PitDraft = Omit<MudPitItem, "capacity_bbl" | "volume_bbl" | "density_pcf" | "mud_type"> & {
  key: string;
  capacity_bbl: string;
  volume_bbl: string;
  density_pcf: string;
  mud_type: string;
};
export type MudPitConfigurationDraft = { name: string; description: string; pits: PitDraft[] };
let nextKey = 0;
function key() { nextKey += 1; return String(nextKey); }
const text = (value: number | null) => value === null ? "" : String(value);

export function blankPit(): PitDraft {
  return { key: key(), name: "", capacity_bbl: "", pit_role: "unknown", volume_bbl: "", density_pcf: "", mud_type: "" };
}
export function initialPitDraft(snapshot?: MudPitConfiguration): MudPitConfigurationDraft {
  return {
    name: snapshot?.name ?? "",
    description: snapshot?.description ?? "",
    pits: snapshot ? snapshot.pits.map((item) => ({
      ...item, key: key(), capacity_bbl: text(item.capacity_bbl),
      volume_bbl: text(item.volume_bbl), density_pcf: text(item.density_pcf),
      mud_type: item.mud_type ?? "",
    })) : [blankPit()],
  };
}
function numeric(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}
export function parsePitDraft(draft: MudPitConfigurationDraft) {
  return mudPitConfigurationCreateSchema.safeParse({
    name: draft.name,
    description: draft.description.trim() || null,
    pits: draft.pits.map(({ key: _key, ...item }) => ({
      ...item, capacity_bbl: numeric(item.capacity_bbl), volume_bbl: numeric(item.volume_bbl),
      density_pcf: numeric(item.density_pcf), mud_type: item.mud_type.trim() || null,
    })),
  });
}
