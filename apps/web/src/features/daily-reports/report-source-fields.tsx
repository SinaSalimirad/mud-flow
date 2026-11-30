import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { DailyReportSnapshot } from "validation";
import { drillStringApi } from "@/features/drill-string/drill-string.api";
import { pumpApi } from "@/features/pumps/pump.api";
import { mudPropertyApi } from "@/features/mud-properties/mud-property.api";
import { mudPitApi } from "@/features/mud-pits/mud-pit.api";
import { solidsControlApi } from "@/features/solids-control/solids-control.api";
import { programApi } from "@/features/wellbore/wellbore.api";
import { SnapshotPicker } from "@/features/hydraulics/snapshot-picker";
import { InventoryField, sectionLabel } from "@/features/inventory/inventory-fields";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import type { ReportDraft } from "./report-form";

type Choice = { id: string; name: string; revision: number };
export function ReportSourceFields({ wellId, draft, snapshot, disabled, patch }: {
  wellId: string; draft: ReportDraft; snapshot?: DailyReportSnapshot; disabled: boolean; patch: (changes: Partial<ReportDraft>) => void;
}) {
  const [stringPage, setStringPage] = useState(1);
  const [stringChoice, setStringChoice] = useState<Choice | undefined>(snapshot?.drill_string ?? undefined);
  const stringQuery = useQuery(drillStringApi.list(wellId, stringPage));
  const [pumpPage, setPumpPage] = useState(1);
  const [pumpChoice, setPumpChoice] = useState<Choice | undefined>(snapshot?.pumps ?? undefined);
  const pumpQuery = useQuery(pumpApi.list(wellId, pumpPage));
  const [mudPage, setMudPage] = useState(1);
  const [mudChoice, setMudChoice] = useState<Choice | undefined>(snapshot?.mud ?? undefined);
  const mudQuery = useQuery(mudPropertyApi.list(wellId, mudPage));
  const [pitPage, setPitPage] = useState(1);
  const [pitChoice, setPitChoice] = useState<Choice | undefined>(snapshot?.pits ?? undefined);
  const pitQuery = useQuery(mudPitApi.list(wellId, pitPage));
  const [solidsPage, setSolidsPage] = useState(1);
  const [solidsChoice, setSolidsChoice] = useState<Choice | undefined>(snapshot?.solids ?? undefined);
  const solidsQuery = useQuery(solidsControlApi.list(wellId, solidsPage));
  const sections = useQuery(programApi.list(wellId));
  const mudDetail = useQuery({ ...mudPropertyApi.detail(wellId, draft.mud_property_configuration_id ?? ""), enabled: !!draft.mud_property_configuration_id });
  const oldSection = snapshot?.section;
  const sectionOptions = sections.data ?? [];
  const visibleSections = oldSection && !sectionOptions.some((row) => row.id === oldSection.id) ? [oldSection, ...sectionOptions] : sectionOptions;
  return <div className="space-y-4">
    <label className="block space-y-1.5 text-sm"><span className="font-medium">Reporting hole section (program)</span>
      <select className="h-9 w-full rounded-md border border-input bg-background px-2" disabled={disabled || sections.isPending || !!sections.error} value={draft.section_id ?? ""} onChange={(event) => patch({ section_id: event.target.value || null })}>
        <option value="">Unassigned / unknown</option>
        {visibleSections.map((row) => <option key={row.id} value={row.id}>{sectionLabel(row)}</option>)}
      </select>
    </label>
    {sections.isPending && <WellSkeleton />}
    {sections.error && <WellQueryError error={sections.error} retry={() => { void sections.refetch(); }} />}
    <div className="grid gap-4 lg:grid-cols-2">
      <SnapshotPicker label="Drill string & BHA" value={draft.drill_string_id ?? ""} selected={stringChoice} data={stringQuery.data} error={stringQuery.error} pending={stringQuery.isPending} page={stringPage} disabled={disabled} onSelect={(value) => { setStringChoice(value); patch({ drill_string_id: value?.id ?? null }); }} onPage={setStringPage} retry={() => { void stringQuery.refetch(); }} />
      <SnapshotPicker label="Mud pumps" value={draft.pump_configuration_id ?? ""} selected={pumpChoice} data={pumpQuery.data} error={pumpQuery.error} pending={pumpQuery.isPending} page={pumpPage} disabled={disabled} onSelect={(value) => { setPumpChoice(value); patch({ pump_configuration_id: value?.id ?? null }); }} onPage={setPumpPage} retry={() => { void pumpQuery.refetch(); }} />
      <SnapshotPicker label="Mud properties" value={draft.mud_property_configuration_id ?? ""} selected={mudChoice} data={mudQuery.data} error={mudQuery.error} pending={mudQuery.isPending} page={mudPage} disabled={disabled} onSelect={(value) => { setMudChoice(value); patch({ mud_property_configuration_id: value?.id ?? null, hydraulic_sample_position: "" }); }} onPage={setMudPage} retry={() => { void mudQuery.refetch(); }} />
      <SnapshotPicker label="Mud pits" value={draft.mud_pit_configuration_id ?? ""} selected={pitChoice} data={pitQuery.data} error={pitQuery.error} pending={pitQuery.isPending} page={pitPage} disabled={disabled} onSelect={(value) => { setPitChoice(value); patch({ mud_pit_configuration_id: value?.id ?? null }); }} onPage={setPitPage} retry={() => { void pitQuery.refetch(); }} />
      <SnapshotPicker label="Solids control" value={draft.solids_control_configuration_id ?? ""} selected={solidsChoice} data={solidsQuery.data} error={solidsQuery.error} pending={solidsQuery.isPending} page={solidsPage} disabled={disabled} onSelect={(value) => { setSolidsChoice(value); patch({ solids_control_configuration_id: value?.id ?? null }); }} onPage={setSolidsPage} retry={() => { void solidsQuery.refetch(); }} />
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="block space-y-1.5 text-sm"><span className="font-medium">Hydraulic sample</span>
        <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={draft.hydraulic_sample_position} disabled={disabled || !draft.mud_property_configuration_id || mudDetail.isPending || !!mudDetail.error} onChange={(event) => patch({ hydraulic_sample_position: event.target.value })}>
          <option value="">Do not calculate hydraulics</option>
          {mudDetail.data?.samples.map((sample, index) => <option key={sample.name} value={String(index + 1)}>{sample.name} · {sample.sample_date} {sample.sample_time ?? ""}</option>)}
        </select>
      </label>
      <InventoryField label="Surface pressure loss (psi)" numeric value={draft.surface_loss_psi} onChange={(surface_loss_psi) => patch({ surface_loss_psi })} />
      <label className="block space-y-1.5 text-sm"><span className="font-medium">Bit model</span>
        <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={draft.bit_model} onChange={(event) => {
          const value = event.target.value;
          if (value === "unknown" || value === "pdc" || value === "conventional") patch({ bit_model: value });
        }}><option value="unknown">Unknown</option><option value="pdc">PDC</option><option value="conventional">Conventional</option></select>
      </label>
    </div>
    {draft.mud_property_configuration_id && mudDetail.error && <WellQueryError error={mudDetail.error} retry={() => { void mudDetail.refetch(); }} />}
    <p className="text-xs text-muted-foreground">Select revisions applicable to this reporting day. Actual geometry and survey are captured from current records when saving the draft. Missing selections remain unknown.</p>
  </div>;
}
