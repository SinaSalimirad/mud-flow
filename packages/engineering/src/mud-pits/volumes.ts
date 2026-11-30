import type { MudPitCalculation, MudPitConfigurationCreate, MudPitItem } from "validation";
import { CUBIC_METRES_PER_BARREL } from "../units";

// International pound and foot definitions. PCF is mass density in lb/ft³.
const KG_PER_CUBIC_METRE_PER_PCF = 0.45359237 / 0.3048 ** 3;
function mass(item: MudPitItem) {
  if (item.volume_bbl === 0) return 0;
  if (item.volume_bbl === null || item.density_pcf === null) return null;
  return item.volume_bbl * CUBIC_METRES_PER_BARREL * item.density_pcf * KG_PER_CUBIC_METRE_PER_PCF / 1000;
}

function roleVolume(items: MudPitItem[], role: MudPitItem["pit_role"]) {
  // A nonempty or unmeasured unclassified pit could belong to any known role.
  if (role !== "unknown" && items.some((item) => item.pit_role === "unknown" && item.volume_bbl !== 0)) return null;
  const selected = items.filter((item) => item.pit_role === role);
  if (selected.some((item) => item.volume_bbl === null)) return null;
  return selected.reduce((sum, item) => sum + Math.round((item.volume_bbl ?? 0) * 1000), 0) / 1000;
}

export function calculateMudPits(input: MudPitConfigurationCreate): MudPitCalculation {
  let capacity = 0;
  let volume = 0;
  let knownMass = 0;
  let massIncomplete = false;
  const unresolved: number[] = [];
  const pits = input.pits.map((item, index) => {
    const capacityMilli = Math.round(item.capacity_bbl * 1000);
    const volumeMilli = item.volume_bbl === null ? null : Math.round(item.volume_bbl * 1000);
    const massMt = mass(item);
    capacity += capacityMilli;
    if (volumeMilli === null) unresolved.push(index + 1);
    else volume += volumeMilli;
    if (massMt === null) massIncomplete = true;
    else knownMass += massMt;
    return {
      position: index + 1,
      fill_pct: volumeMilli === null ? null : volumeMilli / capacityMilli * 100,
      free_capacity_bbl: volumeMilli === null ? null : (capacityMilli - volumeMilli) / 1000,
      mass_mt: massMt,
    };
  });
  return {
    engine_version: "1",
    total_capacity_bbl: capacity / 1000,
    surface_volume_bbl: unresolved.length ? null : volume / 1000,
    known_surface_volume_bbl: volume / 1000,
    active_volume_bbl: roleVolume(input.pits, "active"),
    reserve_volume_bbl: roleVolume(input.pits, "reserve"),
    not_mud_volume_bbl: roleVolume(input.pits, "not-mud"),
    unknown_role_volume_bbl: roleVolume(input.pits, "unknown"),
    free_capacity_bbl: unresolved.length ? null : (capacity - volume) / 1000,
    total_mass_mt: massIncomplete ? null : knownMass,
    unresolved_volume_positions: unresolved,
    pits,
  };
}
