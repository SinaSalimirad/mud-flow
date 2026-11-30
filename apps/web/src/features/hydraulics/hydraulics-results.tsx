import type { HydraulicSegment, HydraulicsResult } from "validation";
import { Card } from "@/components/ui/card";

function format(value: number | null, digits = 2) {
  return value === null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: digits });
}
function Metric({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return <Card className="min-w-0 space-y-1 p-4"><p className="text-xs text-muted-foreground">{label}</p>
    <p className="break-words text-xl font-semibold tabular-nums">{format(value)} <span className="text-xs font-normal text-muted-foreground">{unit}</span></p>
  </Card>;
}

function PressureBreakdown({ result }: { result: HydraulicsResult }) {
  const rows = [
    { label: "Pipe", value: result.pipe_loss_psi },
    { label: "Annulus", value: result.annular_loss_psi },
    { label: "Bit", value: result.bit_loss_psi },
    { label: "Downhole tools", value: result.tool_loss_psi },
    { label: "Surface", value: result.surface_loss_psi },
  ];
  const max = Math.max(1, ...rows.map((row) => row.value ?? 0));
  return <Card className="space-y-3 p-4">
    <h2 className="font-semibold">Pressure breakdown</h2>
    {rows.map((row) => <div key={row.label} className="space-y-1">
      <div className="flex justify-between gap-2 text-sm"><span>{row.label}</span><span className="tabular-nums">{format(row.value)} psi</span></div>
      <div className="h-2 overflow-hidden rounded-sm bg-muted" aria-hidden="true">
        {row.value !== null && <div className="h-full bg-primary/70" style={{ width: `${row.value / max * 100}%` }} />}
      </div>
    </div>)}
    <p className="text-xs text-muted-foreground">Bars compare known losses only. A complete sum requires every contribution.</p>
  </Card>;
}

function SegmentTable({ rows, title, pipe }: { rows: HydraulicSegment[]; title: string; pipe: boolean }) {
  return <Card className="overflow-hidden">
    <div className="border-b p-4"><h2 className="font-semibold">{title}</h2><p className="text-xs text-muted-foreground">MD from surface · {pipe ? "Internal pipe diameter" : "Effective bore and component OD"} · nominal concentric flow</p></div>
    {rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-sm">
      <thead className="bg-muted/50 text-xs text-muted-foreground"><tr>
        {["Component", "Top MD (m)", "Bottom MD (m)", pipe ? "Pipe ID (in)" : "Bore (in)", pipe ? "Inner boundary (in)" : "String OD (in)", "Velocity (ft/min)", "Re", "Regime", "Loss (psi)", "Diagnostic"].map((heading) => <th key={heading} scope="col" className="p-3">{heading}</th>)}
      </tr></thead>
      <tbody>{rows.map((row) => <tr key={`${row.position}-${row.top_md_m}-${row.bottom_md_m}`} className="border-b last:border-0">
        <td className="p-3 font-medium">{row.name}</td><td className="p-3 tabular-nums">{format(row.top_md_m)}</td><td className="p-3 tabular-nums">{format(row.bottom_md_m)}</td>
        <td className="p-3 tabular-nums">{format(row.outer_diameter_inch, 4)}</td><td className="p-3 tabular-nums">{format(row.inner_diameter_inch, 4)}</td>
        <td className="p-3 tabular-nums">{format(row.velocity_ft_min)}</td><td className="p-3 tabular-nums">{format(row.reynolds, 0)}</td>
        <td className="p-3 capitalize">{row.regime}</td><td className="p-3 tabular-nums">{format(row.loss_psi)}</td><td className="p-3 text-xs text-muted-foreground">{row.issue?.replaceAll("-", " ") ?? "—"}</td>
      </tr>)}</tbody>
    </table></div> : <p className="p-4 text-sm text-muted-foreground">No positive-length segments.</p>}
  </Card>;
}

export function HydraulicsResults({ result }: { result: HydraulicsResult }) {
  return <section className="space-y-4" aria-label="Hydraulic preview results">
    <Card className="space-y-1 p-4"><h2 className="font-semibold">Calculation basis</h2>
      <p className="text-sm">{result.source.drill_string_name} · Rev {result.source.drill_string_revision} / {result.source.pump_name} · Rev {result.source.pump_revision}</p>
      <p className="text-sm">{result.source.mud_name} · Rev {result.source.mud_revision} / {result.source.sample_name} · {result.source.sample_date} {result.source.sample_time ?? ""}</p>
      <p className="text-xs text-muted-foreground">Assembled MD {format(result.string_length_m)} m · TVD {format(result.tvd_m)} m · {result.source.geometry_interval_count} current actual intervals · Engine v{result.engine_version} · {new Date(result.calculated_at).toLocaleString()}</p>
    </Card>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Metric label="Flow rate" value={result.flow_gpm} unit="GPM" />
      <Metric label="Mud weight" value={result.mud_weight_pcf} unit="pcf" />
      <Metric label="Modeled total loss" value={result.modeled_total_psi} unit="psi" />
      <Metric label="Recorded SPP" value={result.recorded_spp_psi} unit="psi" />
      <Metric label="Recorded − modeled SPP" value={result.spp_difference_psi} unit="psi" />
      <Metric label="Modeled bottom ECD" value={result.ecd_pcf} unit="pcf" />
      <Metric label="Annular loss" value={result.annular_loss_psi} unit="psi" />
      <Metric label="Pipe loss" value={result.pipe_loss_psi} unit="psi" />
    </div>
    {result.issues.length > 0 && <Card className="space-y-2 p-4"><h2 className="font-semibold">Review required</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{result.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
    </Card>}
    <div className="grid gap-3 xl:grid-cols-2">
      <PressureBreakdown result={result} />
      <Card className="space-y-3 p-4"><h2 className="font-semibold">Rheology & bit hydraulics</h2>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          {[["PV (cP)", result.pv_cp], ["YP (lb/100ft²)", result.yp_lb_100ft2],
            ["Pipe n", result.pipe_fit?.n ?? null], ["Pipe K (field)", result.pipe_fit?.k_field ?? null],
            ["Annular n", result.annular_fit?.n ?? null], ["Annular K (field)", result.annular_fit?.k_field ?? null],
            ["TFA (in²)", result.tfa_in2], ["Jet velocity (ft/s)", result.jet_velocity_ft_sec],
            ["Bit HHP (hp)", result.bit_hhp], ["HSI (hp/in²)", result.bit_hsi],
            ["Bit pressure share (%)", result.bit_pressure_share_pct], ["Bit loss (psi)", result.bit_loss_psi],
          ].map(([label, value]) => <div key={String(label)}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-medium tabular-nums">{format(typeof value === "number" ? value : null, 4)}</dd></div>)}
        </dl>
      </Card>
    </div>
    <SegmentTable rows={result.pipe_segments} title="Pipe flow segments" pipe />
    <SegmentTable rows={result.annular_segments} title="Annular flow segments" pipe={false} />
    <p className="text-xs text-muted-foreground">Unsaved engineering preview. Empirical source correlations assume steady single-phase flow and uniform concentric geometry. No cuttings, eccentricity, surge/swab, pressure-window check or operational recommendation. Verify independently before field use.</p>
  </section>;
}
