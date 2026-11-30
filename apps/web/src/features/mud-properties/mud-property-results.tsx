import { useQuery } from "@tanstack/react-query";
import type { MudPropertyCalculation, MudPropertyConfiguration, MudPropertySample } from "validation";
import { Card } from "@/components/ui/card";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { sampleFieldGroups } from "./mud-property-fields.data";
import { mudPropertyApi } from "./mud-property.api";

function format(value: number | null | undefined) {
  return value == null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

const issueLabels = {
  "negative-pv": "Negative PV: review dial readings and model assumptions.",
  "negative-yp": "Negative YP: the Bingham intercept is negative; review before use.",
  "retort-sum-not-100": "Reported oil + water + solids does not equal 100%. Check phase basis and measurements.",
  "incomplete-rheology": "PV and YP require both 600 and 300 RPM readings.",
};

function RheologyCard({ sample, result }: { sample: MudPropertySample; result?: MudPropertyCalculation["samples"][number] }) {
  const readings = [
    { rpm: 3, value: sample.rpm_3 }, { rpm: 6, value: sample.rpm_6 },
    { rpm: 100, value: sample.rpm_100 }, { rpm: 200, value: sample.rpm_200 },
    { rpm: 300, value: sample.rpm_300 }, { rpm: 600, value: sample.rpm_600 },
  ];
  const max = Math.max(1, ...readings.map((row) => row.value ?? 0));
  return (
    <Card className="min-w-0 space-y-3 p-4">
      <div><h3 className="break-words font-semibold">{sample.name}</h3>
        <p className="text-xs text-muted-foreground">{sample.sample_date} · {sample.sample_time ?? "Time unknown"} · {sample.fluid_type.toUpperCase()} · {sample.sample_from ?? "Source unknown"}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        {[
          ["MW (pcf)", sample.mud_weight_pcf], ["PV (cP)", result?.pv_cp],
          ["YP (lb/100ft²)", result?.yp_lb_100ft2], ["AV (cP)", result?.apparent_viscosity_cp],
          ["Oil ratio (%)", result?.oil_ratio_pct], ["Water ratio (%)", result?.water_ratio_pct],
          ["Oil + water + solids (%)", result?.reported_oil_water_solids_sum_pct],
        ].map(([label, value]) => <div key={String(label)}><p className="text-xs text-muted-foreground">{label}</p><p className="font-medium tabular-nums">{format(typeof value === "number" ? value : null)}</p></div>)}
      </div>
      <div className="space-y-2 border-t pt-3" aria-label="Recorded viscometer dial readings">
        <p className="text-xs font-medium">Viscometer readings (local scale)</p>
        {readings.map((reading) => <div key={reading.rpm} className="grid grid-cols-[52px_1fr_48px] items-center gap-2 text-xs">
          <span>{reading.rpm} RPM</span>
          <div className="h-2 overflow-hidden rounded-sm bg-muted" aria-hidden="true">
            {reading.value !== null && <div className="h-full bg-primary/70" style={{ width: `${reading.value / max * 100}%` }} />}
          </div>
          <span className="text-right tabular-nums">{format(reading.value)}</span>
        </div>)}
      </div>
      {result?.issues.map((issue) => <p key={issue} className="text-xs text-muted-foreground">{issueLabels[issue]}</p>)}
    </Card>
  );
}

function SampleComparison({ snapshot }: { snapshot: MudPropertyConfiguration }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b p-4"><h2 className="font-semibold">Laboratory comparison</h2><p className="text-xs text-muted-foreground">Reported values, without filling missing readings.</p></div>
      {sampleFieldGroups.map((group) => <details key={group.title} className="border-b p-3 last:border-0">
        <summary className="cursor-pointer text-sm font-medium">{group.title}</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr><th scope="col" className="min-w-52 p-2">Property</th>{snapshot.samples.map((sample) => <th key={sample.name} scope="col" className="min-w-28 p-2">{sample.name}</th>)}</tr>
            </thead>
            <tbody>{group.fields.map(([field, label]) => <tr key={field} className="border-b last:border-0">
              <th scope="row" className="p-2 font-normal">{label}</th>
              {snapshot.samples.map((sample) => <td key={sample.name} className="p-2 tabular-nums">{format(sample[field])}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
      </details>)}
      <div className="space-y-2 p-4 text-sm">
        {snapshot.samples.map((sample) => <div key={sample.name} className="space-y-1">
          <p className="font-medium">{sample.name}</p>
          <p className="text-xs text-muted-foreground">Fluid: {sample.fluid_name ?? "—"} · Flowline note: {sample.flowline_temp_note ?? "—"}</p>
          {sample.remarks && <p className="whitespace-pre-wrap break-words">{sample.remarks}</p>}
        </div>)}
      </div>
    </Card>
  );
}

export function MudPropertyResults({ snapshot }: { snapshot: MudPropertyConfiguration }) {
  const result = useQuery(mudPropertyApi.calculation(snapshot.well_id, snapshot.id));
  const calculation = result.error ? undefined : result.data;
  return (
    <section className="space-y-4" aria-label="Mud properties">
      {result.isPending && <WellSkeleton />}
      {result.error && <WellQueryError error={result.error} retry={() => { void result.refetch(); }} />}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {snapshot.samples.map((sample, index) => <RheologyCard key={sample.name} sample={sample} result={calculation?.samples[index]} />)}
      </div>
      <SampleComparison snapshot={snapshot} />
      <p className="text-xs text-muted-foreground">Engine v{calculation?.engine_version ?? "—"} · Nominal Bingham PV/YP from standard dial readings; no hydraulics or salt-corrected solids are inferred. Oil/water ratio normalizes only the reported oil and water phases.</p>
    </section>
  );
}
