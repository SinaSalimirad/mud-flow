import type { PumpCalculation, PumpConfigurationCreate, PumpData } from "validation";
import { circularArea } from "../units";

const CUBIC_INCHES_PER_US_GALLON = 231;
const LITRES_PER_US_GALLON = 3.785411784;

function theoreticalOutput(pump: PumpData): number | null {
  const pistonArea = circularArea(pump.liner_diameter_inch);
  const stroke = pump.stroke_length_inch;
  if (pump.pump_type === "triplex")
    return 3 * pistonArea * stroke / CUBIC_INCHES_PER_US_GALLON;
  // A conventional double-acting duplex has two cylinders and a rod on one side of each.
  // Without rod geometry, the theoretical displacement is not determined.
  if (pump.rod_diameter_inch === null) return null;
  const rodArea = circularArea(pump.rod_diameter_inch);
  return 2 * (2 * pistonArea - rodArea) * stroke / CUBIC_INCHES_PER_US_GALLON;
}

function calculatePump(pump: PumpData, position: number): PumpCalculation["pumps"][number] {
  const theoretical = theoreticalOutput(pump);
  const estimated = theoretical === null ? null : theoretical * pump.efficiency_pct / 100;
  const measured = pump.measured_output_gal_per_stroke;
  const effective = measured ?? estimated;
  const flow = pump.operating_state === "stopped" ? 0 :
    pump.strokes_per_minute === null || effective === null ? null : effective * pump.strokes_per_minute;
  return {
    position,
    theoretical_gal_per_stroke: theoretical,
    estimated_gal_per_stroke: estimated,
    effective_gal_per_stroke: effective,
    output_source: measured !== null ? "measured" : estimated !== null ? "estimated" : "unknown",
    flow_gpm: flow,
    flow_lpm: flow === null ? null : flow * LITRES_PER_US_GALLON,
    flow_bbl_min: flow === null ? null : flow / 42,
  };
}

export function calculatePumpConfiguration(input: PumpConfigurationCreate): PumpCalculation {
  const pumps = input.pumps.map((pump, index) => calculatePump(pump, index + 1));
  const unresolved = pumps.filter((pump) => pump.flow_gpm === null).map((pump) => pump.position);
  const modeled = pumps.reduce((sum, pump) => sum + (pump.flow_gpm ?? 0), 0);
  const total = unresolved.length ? null : modeled;
  return {
    engine_version: "1",
    pumps,
    total_gpm: total,
    total_lpm: total === null ? null : total * LITRES_PER_US_GALLON,
    total_bbl_min: total === null ? null : total / 42,
    modeled_gpm: modeled,
    unresolved_positions: unresolved,
  };
}
