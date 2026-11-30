import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { type DailyReport, type DailyReportCreate, reportVolumeFields } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InventoryField } from "@/features/inventory/inventory-fields";
import { dailyReportApi } from "./daily-report.api";
import { blankOperation, createDraft, parseReportDraft, type ReportDraft, volumeLabels } from "./report-form";
import { ReportSourceFields } from "./report-source-fields";

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block space-y-1.5 text-sm"><span className="font-medium">{label}</span>
    <textarea rows={3} maxLength={8000} className="w-full rounded-md border border-input bg-background p-2" value={value} onChange={(event) => onChange(event.target.value)} />
  </label>;
}
function Operations({ draft, patch }: { draft: ReportDraft; patch: (changes: Partial<ReportDraft>) => void }) {
  return <div className="space-y-3">
    {draft.operations.map((row) => <div key={row.key} className="space-y-2 rounded-md border p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <InventoryField label="Activity" value={row.activity} onChange={(activity) => patch({ operations: draft.operations.map((item) => item.key === row.key ? { ...item, activity } : item) })} />
        <InventoryField label="Hours (0–24)" numeric value={row.hours} onChange={(hours) => patch({ operations: draft.operations.map((item) => item.key === row.key ? { ...item, hours } : item) })} />
      </div>
      <TextArea label="Operation note" value={row.note} onChange={(note) => patch({ operations: draft.operations.map((item) => item.key === row.key ? { ...item, note } : item) })} />
      <Button variant="outline" size="sm" onClick={() => patch({ operations: draft.operations.filter((item) => item.key !== row.key) })}>Remove activity</Button>
    </div>)}
    <Button variant="outline" disabled={draft.operations.length >= 100} onClick={() => patch({ operations: [...draft.operations, blankOperation()] })}>Add activity</Button>
    <p className="text-xs text-muted-foreground">Enter non-overlapping daily activity durations. Blank hours remain unknown.</p>
  </div>;
}

export function ReportEditor({ wellId, report, writable, onClose, onSaved }: {
  wellId: string; report?: DailyReport; writable: boolean; onClose: () => void; onSaved: (report: DailyReport) => void;
}) {
  const client = useQueryClient();
  const [date, setDate] = useState(report?.report_date ?? "");
  const [number, setNumber] = useState(report ? String(report.report_no) : "");
  const [draft, setDraft] = useState(() => createDraft(report?.payload));
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: (input: DailyReportCreate) => report ? dailyReportApi.update(wellId, report.id, report.version, input.payload) : dailyReportApi.create(wellId, input),
    onSuccess: async (saved) => { await client.invalidateQueries({ queryKey: dailyReportApi.all(wellId) }); toast.success("Draft captured."); onSaved(saved); },
    onError: () => { void client.invalidateQueries({ queryKey: dailyReportApi.all(wellId) }); },
  });
  const disabled = !writable || mutation.isPending;
  function patch(changes: Partial<ReportDraft>) { setDraft((current) => ({ ...current, ...changes })); setError(""); }
  function save() {
    if (disabled) return;
    const parsed = parseReportDraft(date, number, draft);
    if (!parsed.success) { setError(parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("\n")); return; }
    setError(""); mutation.mutate(parsed.data);
  }
  return <Card className="space-y-4 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{report ? "Edit draft and refresh sources" : "New daily report"}</h2><Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button></div>
    <fieldset disabled={disabled} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <InventoryField label="Report date *" date disabled={!!report} value={date} onChange={setDate} />
        <InventoryField label="Report number *" numeric disabled={!!report} value={number} onChange={setNumber} />
        <InventoryField label="Operator" value={draft.operator} onChange={(operator) => patch({ operator })} />
        <InventoryField label="Contractor" value={draft.contractor} onChange={(contractor) => patch({ contractor })} />
        <InventoryField label="Mud engineer" value={draft.engineer} onChange={(engineer) => patch({ engineer })} />
        <InventoryField label="Present activity" value={draft.current_activity} onChange={(current_activity) => patch({ current_activity })} />
        <InventoryField label="Bit MD (m)" numeric value={draft.bit_depth_m} onChange={(bit_depth_m) => patch({ bit_depth_m })} />
        <InventoryField label="Hole TD (m)" numeric value={draft.hole_td_m} onChange={(hole_td_m) => patch({ hole_td_m })} />
        <InventoryField label="Bit TVD (m)" numeric value={draft.tvd_m} onChange={(tvd_m) => patch({ tvd_m })} />
        <InventoryField label="Daily drilled (m)" numeric value={draft.drilled_m} onChange={(drilled_m) => patch({ drilled_m })} />
      </div>
      <details open className="space-y-3 rounded-md border p-3"><summary className="cursor-pointer font-medium">Engineering sources</summary><ReportSourceFields wellId={wellId} draft={draft} snapshot={report?.snapshot} disabled={disabled} patch={patch} /></details>
      <details className="space-y-3 rounded-md border p-3"><summary className="cursor-pointer font-medium">Daily operations & remarks</summary>
        <Operations draft={draft} patch={patch} />
        <TextArea label="Drilling remarks" value={draft.drilling_remarks} onChange={(drilling_remarks) => patch({ drilling_remarks })} />
        <TextArea label="Drilling fluids remarks and treatment" value={draft.fluid_remarks} onChange={(fluid_remarks) => patch({ fluid_remarks })} />
        <TextArea label="Next plan" value={draft.next_plan} onChange={(next_plan) => patch({ next_plan })} />
      </details>
      <details className="space-y-3 rounded-md border p-3"><summary className="cursor-pointer font-medium">Mud volume accounting (bbl)</summary>
        <p className="text-xs text-muted-foreground">Use the same mud-only system boundary for start and observed end; exclude non-mud fluids. Confirm zero explicitly. Chemical volume is a documented input, not inferred from product mass or SG.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{reportVolumeFields.map((field) => <InventoryField key={field} label={volumeLabels[field]} numeric value={draft.volume[field]} onChange={(value) => setDraft((current) => ({ ...current, volume: { ...current.volume, [field]: value } }))} />)}</div>
      </details>
    </fieldset>
    {(error || mutation.error) && <p role="alert" className="whitespace-pre-wrap text-sm text-destructive">{error || mutation.error?.message}</p>}
    <Button disabled={disabled} onClick={save}>{mutation.isPending ? "Capturing…" : "Save draft & capture sources"}</Button>
  </Card>;
}
