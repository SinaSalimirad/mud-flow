import type { DailyReport } from "validation";
import { reportVolumeFields } from "validation";
import { ReportTable, ReportValues, valueText as v } from "./report-table";
import { ReportEngineering } from "./report-engineering";
import { ReportInventoryView } from "./report-inventory-view";
import { volumeLabels } from "./report-form";

export function ReportDocument({ report }: { report: DailyReport }) {
  const s = report.snapshot;
  const p = report.payload;
  const volume = s.volume_result;
  return <article className="dmr-print space-y-5 rounded-lg border bg-card p-4 md:p-6">
    <header className="border-b pb-3">
      <p className="text-xs font-medium uppercase tracking-wide">MudFlow · Daily drilling fluids report</p>
      <h2 className="text-xl font-semibold">DMR #{report.report_no} · {report.report_date}</h2>
      <p className="text-sm">{s.header.well_name} · {s.header.rig_name} · {report.status.toUpperCase()}</p>
      <p className="text-xs text-muted-foreground">Version {report.version} · Captured {s.captured_at} · Finalized {v(report.finalized_at)}</p>
    </header>
    <ReportValues title="General information" entries={[["Project", s.header.project_name], ["Field", s.header.field], ["Well", s.header.well_name], ["Rig", s.header.rig_name], ["Designation", s.header.designation], ["Spud date", s.header.spud_date], ["Operator", p.operator], ["Contractor", p.contractor], ["Mud engineer", p.engineer], ["Present activity", p.current_activity], ["Program section", s.section ? `${s.section.planned_hole_diameter_inch} in · TD ${s.section.planned_section_td_m} m` : null], ["Bit MD (m)", p.bit_depth_m], ["Hole TD (m)", p.hole_td_m], ["TVD (m)", p.tvd_m], ["Daily drilled (m)", p.drilled_m]]} />
    <ReportTable title="Daily operations" headings={["Activity", "Hours", "Note"]} rows={p.operations.map((row,i) => ({ id: String(i+1), cells: [row.activity, v(row.hours), v(row.note)] }))} />
    <p className="text-sm">Known hours: {s.known_operation_hours} · Complete total: {v(s.operation_hours)}</p>
    {[["Drilling remarks", p.drilling_remarks], ["Drilling fluids remarks and treatment", p.fluid_remarks], ["Next plan", p.next_plan]].map(([label, note]) => <section key={label} className="space-y-1"><h3 className="font-semibold">{label}</h3><p className="whitespace-pre-wrap break-words text-sm">{v(note)}</p></section>)}
    <ReportValues title="Mud volume accounting (bbl)" entries={[...reportVolumeFields.map((key): [string, number | null] => [volumeLabels[key], p.volume[key]]), ["Built", volume.built_bbl], ["Total losses", volume.losses_bbl], ["Expected end", volume.expected_end_bbl], ["Observed end", volume.observed_end_bbl], ["Observed − expected", volume.difference_bbl], ["Balance status", volume.status]]} />
    <ReportEngineering snapshot={s} />
    <ReportInventoryView snapshot={s} />
    <section className="space-y-2 border-t pt-3"><h3 className="font-semibold">Review and exceptions</h3>
      {s.warnings.length ? <ul className="list-disc space-y-1 pl-5 text-xs">{s.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul> : <p className="text-sm">No automatic warnings.</p>}
      <p className="whitespace-pre-wrap break-words text-sm">Review note: {v(report.review_note)}</p>
      <p className="text-xs text-muted-foreground">Historical capture of selected records, not an authenticated approval or engineering safety certification.</p>
    </section>
  </article>;
}
