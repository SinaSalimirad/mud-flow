import { useQuery } from "@tanstack/react-query";
import type { DrillString, DrillStringCalculation } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { drillStringApi } from "./drill-string.api";

export function displayNumber(value: number | null | undefined, digits = 2) {
  return value == null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function Metric({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <Card className="min-w-0 space-y-1 p-3 sm:p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="break-words text-xl font-semibold tabular-nums">{displayNumber(value, unit === "in²" ? 6 : 2)} <span className="text-xs font-normal text-muted-foreground">{unit}</span></p>
    </Card>
  );
}

export function VolumeSummary({ calculation }: { calculation: DrillStringCalculation }) {
  return (
    <section className="space-y-3" aria-label="Engineering results">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <Metric label="String length" value={calculation.total_length_m} unit="m" />
        <Metric label="BHA length" value={calculation.bha_length_m} unit="m" />
        <Metric label="Internal capacity" value={calculation.internal_bbl} unit="bbl" />
        <Metric label="Steel displacement" value={calculation.steel_bbl} unit="bbl" />
        <Metric label="Closed displacement" value={calculation.closed_bbl} unit="bbl" />
        <Metric label="Effective TFA" value={calculation.tfa.effective_in2} unit="in²" />
      </div>
      {!!calculation.unmodeled_positions.length && (
        <Card className="space-y-2 p-4">
          <p role="status" className="text-sm font-medium">Incomplete volume model</p>
          <p className="text-sm text-muted-foreground">Components {calculation.unmodeled_positions.join(", ")} are unmodeled. Full-string totals are unknown. The following modeled subtotals exclude those tools.</p>
          <p className="text-sm tabular-nums">Internal: {displayNumber(calculation.modeled_internal_bbl)} bbl · Steel: {displayNumber(calculation.modeled_steel_bbl)} bbl · Closed: {displayNumber(calculation.modeled_closed_bbl)} bbl</p>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">Engine v{calculation.engine_version} · Uniform-cylinder estimates · Values rounded only for display.</p>
    </section>
  );
}

export function BitSummary({ snapshot, calculation }: { snapshot: DrillString; calculation?: DrillStringCalculation }) {
  const bit = snapshot.bit;
  return (
    <Card className="space-y-3 p-4">
      <h2 className="font-semibold">Bit & nozzles</h2>
      {!bit ? <p className="text-sm text-muted-foreground">No bit details recorded.</p> : (
        <>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Bit type", bit.bit_type ?? "—"],
              ["Bit size (in)", displayNumber(bit.bit_size_inch, 6)],
              ["Manufacturer", bit.manufacturer ?? "—"],
              ["Known TFA (in²)", displayNumber(bit.known_tfa_in2, 6)],
              ["Nozzle TFA (in²)", displayNumber(calculation?.tfa.nozzle_in2, 6)],
              ["Effective TFA source", calculation?.tfa.source ?? "—"],
            ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}
          </dl>
          <div className="border-t pt-3 text-sm">
            {bit.nozzles.length ? bit.nozzles.map((nozzle) => <p key={nozzle.size_32nd_inch}>{nozzle.quantity} × {nozzle.size_32nd_inch}/32 in</p>) : <p className="text-muted-foreground">No nozzle groups recorded.</p>}
          </div>
          {bit.known_tfa_in2 !== null && calculation?.tfa.nozzle_in2 != null && <p className="text-xs text-muted-foreground">Known area takes precedence; compare both values before operational use.</p>}
        </>
      )}
      <p className="border-t pt-3 text-sm">Recorded downhole pressure loss: {displayNumber(snapshot.downhole_pressure_loss_psi)} psi</p>
    </Card>
  );
}

const issueLabels = {
  "missing-geometry": "No actual bore interval",
  "ambiguous-geometry": "Conflicting bore geometry",
  "unmodeled-tool": "Unmodeled tool",
  "no-clearance": "No nominal radial clearance",
};

export function AnnularPreview({ wellId, configurationId }: { wellId: string; configurationId: string }) {
  const result = useQuery(drillStringApi.annular(wellId, configurationId));
  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-semibold">Annular volume preview</h2><p className="text-xs text-muted-foreground">Current actual geometry, string starting at MD 0. Not historical or a clearance certification.</p></div>
        <Button size="sm" variant="outline" disabled={result.isFetching} onClick={() => { void result.refetch(); }}>Refresh geometry</Button>
      </div>
      {result.isPending && <WellSkeleton />}
      {result.error && <WellQueryError error={result.error} retry={() => { void result.refetch(); }} />}
      {result.data && !result.error && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Metric label="Total annular volume" value={result.data.annular_bbl} unit="bbl" />
            <Metric label="Modeled subtotal" value={result.data.modeled_annular_bbl} unit="bbl" />
          </div>
          <p className="text-sm text-muted-foreground">Modeled {displayNumber(result.data.covered_length_m)} m · Unresolved {displayNumber(result.data.unresolved_length_m)} m</p>
          <details className="rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">Depth segments ({result.data.segments.length})</summary>
            <div className="mt-3 max-h-80 overflow-auto">
              <table className="w-full min-w-[550px] text-left text-xs">
                <thead><tr>{["Tool #", "Top MD (m)", "Bottom MD (m)", "Bore (in)", "Volume (bbl)", "Condition"].map((label) => <th key={label} scope="col" className="border-b p-2">{label}</th>)}</tr></thead>
                <tbody>{result.data.segments.map((segment) => <tr key={`${segment.position}:${segment.top_md_m}`} className="border-b last:border-0">
                  <td className="p-2">{segment.position}</td><td className="p-2">{displayNumber(segment.top_md_m)}</td><td className="p-2">{displayNumber(segment.bottom_md_m)}</td><td className="p-2">{displayNumber(segment.bore_diameter_inch, 4)}</td><td className="p-2">{displayNumber(segment.annular_bbl)}</td><td className="p-2">{segment.issue ? issueLabels[segment.issue] : "Modeled"}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Card>
  );
}
