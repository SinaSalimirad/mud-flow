import { useQuery } from "@tanstack/react-query";
import { Waves } from "lucide-react";
import type { PumpCalculation, PumpConfiguration } from "validation";
import { Card } from "@/components/ui/card";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { pumpApi } from "./pump.api";

function format(value: number | null | undefined, digits = 2) {
  return value == null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function Metric({ label, value, unit }: { label: string; value: number | null | undefined; unit: string }) {
  return (
    <Card className="min-w-0 space-y-1 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="break-words text-xl font-semibold tabular-nums">{format(value)} <span className="text-xs font-normal text-muted-foreground">{unit}</span></p>
    </Card>
  );
}

function PumpTable({ snapshot, calculation }: { snapshot: PumpConfiguration; calculation?: PumpCalculation }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b p-4">
        <h2 className="font-semibold">Pump equipment</h2>
        <p className="text-xs text-muted-foreground">Dimensions in inches · US gallons · operating conditions recorded in this revision.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>{["Pump / Model", "Type", "Liner", "Stroke", "Rod", "Eff. %", "State", "SPM", "Gal/stk", "GPM"].map((label) => <th key={label} scope="col" className="p-3 font-medium">{label}</th>)}</tr>
          </thead>
          <tbody>{snapshot.pumps.map((pump, index) => {
            const result = calculation?.pumps[index];
            return (
              <tr key={pump.name} className="border-b last:border-0">
                <td className="p-3"><p className="font-medium">{pump.name}</p><p className="text-xs text-muted-foreground">{pump.model}</p></td>
                <td className="p-3 capitalize">{pump.pump_type}</td>
                <td className="p-3 tabular-nums">{format(pump.liner_diameter_inch, 4)}</td>
                <td className="p-3 tabular-nums">{format(pump.stroke_length_inch, 4)}</td>
                <td className="p-3 tabular-nums">{format(pump.rod_diameter_inch, 4)}</td>
                <td className="p-3 tabular-nums">{format(pump.efficiency_pct)}</td>
                <td className="p-3 capitalize">{pump.operating_state}</td>
                <td className="p-3 tabular-nums">{format(pump.strokes_per_minute)}</td>
                <td className="p-3 tabular-nums">{format(result?.effective_gal_per_stroke, 4)}<p className="text-xs text-muted-foreground">{result?.output_source}</p></td>
                <td className="p-3 tabular-nums">{format(result?.flow_gpm)}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </Card>
  );
}

function PumpOutputCards({ snapshot, calculation }: { snapshot: PumpConfiguration; calculation?: PumpCalculation }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {snapshot.pumps.map((pump, index) => {
        const result = calculation?.pumps[index];
        return (
          <Card key={pump.name} className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2"><Waves className="size-5 text-primary" aria-hidden="true" /><span className="rounded-md border bg-muted px-2 py-1 text-xs capitalize">{pump.operating_state}</span></div>
            <div><h3 className="break-words font-semibold">{pump.name}</h3><p className="text-xs text-muted-foreground">{pump.model} · {pump.pump_type}</p></div>
            <p className="text-2xl font-semibold tabular-nums">{format(result?.flow_gpm)} <span className="text-sm font-normal text-muted-foreground">GPM</span></p>
            <dl className="space-y-2 border-t pt-3 text-xs">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Theoretical gal/stk</dt><dd>{format(result?.theoretical_gal_per_stroke, 4)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Estimated gal/stk</dt><dd>{format(result?.estimated_gal_per_stroke, 4)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Measured gal/stk</dt><dd>{format(pump.measured_output_gal_per_stroke, 6)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Effective source</dt><dd className="capitalize">{result?.output_source ?? "—"}</dd></div>
            </dl>
          </Card>
        );
      })}
    </div>
  );
}

export function PumpResults({ snapshot }: { snapshot: PumpConfiguration }) {
  const result = useQuery(pumpApi.calculation(snapshot.well_id, snapshot.id));
  const calculation = result.error ? undefined : result.data;
  return (
    <section className="space-y-4" aria-label="Pump output results">
      {result.isPending && <WellSkeleton />}
      {result.error && <WellQueryError error={result.error} retry={() => { void result.refetch(); }} />}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric label="Total flow" value={calculation?.total_gpm} unit="GPM" />
        <Metric label="Total flow" value={calculation?.total_lpm} unit="L/min" />
        <Metric label="Total flow" value={calculation?.total_bbl_min} unit="bbl/min" />
        <Metric label="Recorded SPP" value={snapshot.standpipe_pressure_psi} unit="psi" />
      </div>
      {calculation && calculation.unresolved_positions.length > 0 && <Card className="space-y-1 p-4">
        <p role="status" className="font-medium">Incomplete flow estimate</p>
        <p className="text-sm text-muted-foreground">Unresolved pump positions: {calculation.unresolved_positions.join(", ")}. Known subtotal: {format(calculation.modeled_gpm)} GPM. Total flow is unknown.</p>
      </Card>}
      <PumpTable snapshot={snapshot} calculation={calculation} />
      <PumpOutputCards snapshot={snapshot} calculation={calculation} />
      <p className="text-xs text-muted-foreground">Nominal circulation estimate · Engine v{calculation?.engine_version ?? "—"} · No intermediate rounding · SPP is a recorded input, not calculated pressure.</p>
    </section>
  );
}
