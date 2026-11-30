import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { type DailyReport, dailyReportFinalizeSchema, dailyReportWellParamsSchema } from "validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { projectApi } from "@/features/projects/projects.api";
import { wellApi } from "@/features/wells/wells.api";
import { WellPagination, WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { dailyReportApi } from "./daily-report.api";
import { ReportEditor } from "./report-editor";
import { ReportDocument } from "./report-document";

function exportJson(report: DailyReport) {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `DMR-${report.report_no}-${report.report_date}-v${report.version}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function FinalizePanel({ wellId, report, writable, onSaved }: { wellId: string; report: DailyReport; writable: boolean; onSaved: (report: DailyReport) => void }) {
  const client = useQueryClient();
  const [acknowledged, setAcknowledged] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const input = dailyReportFinalizeSchema.safeParse({ expected_version: report.version, acknowledged, review_note: reviewNote });
  const mutation = useMutation({
    mutationFn: (note: string) => dailyReportApi.finalize(wellId, report.id, report.version, note),
    onSuccess: async (saved) => { await client.invalidateQueries({ queryKey: dailyReportApi.all(wellId) }); toast.success("Report finalized."); onSaved(saved); },
    onError: () => { void client.invalidateQueries({ queryKey: dailyReportApi.all(wellId) }); },
  });
  return <Card className="dmr-screen-only space-y-3 p-4">
    <h3 className="font-semibold">Finalize reviewed capture</h3>
    <p className="text-sm text-muted-foreground">Review the report and its exceptions below. Finalization freezes this exact captured version, not the current live source data. Save the draft again to refresh sources if anything has changed.</p>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={acknowledged} disabled={!writable || mutation.isPending} onChange={(event) => setAcknowledged(event.target.checked)} /><span>I reviewed this capture and its warnings. I understand the report cannot be edited after finalization.</span></label>
    <label className="block space-y-1 text-sm"><span className="font-medium">Review note *</span><textarea rows={3} maxLength={4000} className="w-full rounded-md border border-input bg-background p-2" value={reviewNote} disabled={!writable || mutation.isPending} onChange={(event) => setReviewNote(event.target.value)} /></label>
    {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
    <Button disabled={!writable || !input.success || mutation.isPending} onClick={() => { if (input.success) mutation.mutate(input.data.review_note); }}>{mutation.isPending ? "Finalizing…" : "Finalize report"}</Button>
  </Card>;
}

function ReportWorkspace({ wellId }: { wellId: string }) {
  const client = useQueryClient();
  const well = useQuery({ ...wellApi.detail(wellId), refetchInterval: 30000, refetchOnWindowFocus: "always" });
  const project = useQuery({ ...projectApi.detail(well.data?.project_id ?? ""), enabled: !!well.data, refetchInterval: 30000, refetchOnWindowFocus: "always" });
  const writable = !!well.data && !!project.data && !well.error && !project.error && well.isFetchedAfterMount && project.isFetchedAfterMount && well.data.archived_at === null && project.data.archived_at === null;
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"draft" | "finalized" | undefined>();
  const [selectedId, setSelectedId] = useState("");
  const [editor, setEditor] = useState<"create" | DailyReport>();
  const list = useQuery({ ...dailyReportApi.list(wellId, page, status), enabled: !!well.data });
  const detail = useQuery({ ...dailyReportApi.detail(wellId, selectedId), enabled: !!selectedId && !!well.data });
  function saved(report: DailyReport) {
    client.setQueryData(dailyReportApi.detail(wellId, report.id).queryKey, report);
    setSelectedId(report.id);
    setEditor(undefined);
    setPage(1);
  }
  if (well.isPending) return <WellSkeleton />;
  if (well.error || !well.data) return <div className="space-y-3 p-6">{well.error && <WellQueryError error={well.error} retry={() => { void well.refetch(); }} />}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  const report = detail.error ? undefined : detail.data;
  return <div className="dmr-workspace mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
    <style>{`@media print {
      @page { size: A4; margin: 12mm; }
      body:has(.dmr-print) { background: white !important; color: black !important; }
      body:has(.dmr-print) aside, body:has(.dmr-print) main > header, .dmr-screen-only, body:has(.dmr-print) [data-sonner-toaster] { display: none !important; }
      body:has(.dmr-print) #root, body:has(.dmr-print) #root > div, body:has(.dmr-print) main, .dmr-workspace { display: block !important; width: auto !important; max-width: none !important; padding: 0 !important; margin: 0 !important; min-height: 0 !important; }
      .dmr-print { background: white !important; color: black !important; border: 0 !important; padding: 0 !important; font-size: 10pt; }
      .dmr-print * { color: black !important; border-color: #b0b0b0 !important; box-shadow: none !important; }
      .dmr-print table { width: 100%; table-layout: auto; font-size: 8pt; }
      .dmr-print th { background: #e7e7e7 !important; }
      .dmr-print td, .dmr-print th { padding: 4px !important; overflow-wrap: anywhere; }
      .dmr-print thead { display: table-header-group; }
      .dmr-print tr { break-inside: avoid; }
      .dmr-print h2, .dmr-print h3 { break-after: avoid; }
      .dmr-print .overflow-x-auto { overflow: visible !important; }
    }`}</style>
    <div className="dmr-screen-only space-y-4">
      <nav className="flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb"><Link to="/wells">Wells</Link><span>/</span><Link to="/wells/$wellId" params={{ wellId }}>{well.data.name}</Link><span>/ Daily Mud Reports</span></nav>
      <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">Daily Mud Reports</h1><p className="text-sm text-muted-foreground">Capture, review and archive the daily engineering report.</p></div><Button disabled={!writable || !!editor} onClick={() => setEditor("create")}>New report</Button></header>
      {!writable && <p className="text-sm text-muted-foreground">Read-only until the well and project are verified as available. {project.error && <Button variant="outline" size="sm" onClick={() => { void project.refetch(); }}>Retry project lookup</Button>}</p>}
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Report history</h2>
          <label className="flex items-center gap-2 text-sm">Status
            <select className="h-9 rounded-md border border-input bg-background px-2" value={status ?? ""} disabled={!!editor} onChange={(event) => { const value = event.target.value; setStatus(value === "draft" || value === "finalized" ? value : undefined); setPage(1); }}>
              <option value="">All</option><option value="draft">Draft</option><option value="finalized">Finalized</option>
            </select>
          </label>
        </div>
        {list.isPending && <WellSkeleton />}
        {list.error && <WellQueryError error={list.error} retry={() => { void list.refetch(); }} />}
        {list.data && !list.error && <>
          {list.data.data.length ? <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{list.data.data.map((row) => <button key={row.id} type="button" disabled={!!editor} className={`space-y-1 rounded-md border p-3 text-left hover:bg-accent disabled:opacity-60 ${selectedId === row.id ? "border-primary bg-primary/10" : ""}`} aria-pressed={selectedId === row.id} onClick={() => setSelectedId(row.id)}>
            <p className="font-medium">DMR #{row.report_no} · {row.report_date}</p><p className="text-xs capitalize text-muted-foreground">{row.status} · Version {row.version}</p>
          </button>)}</div> : <p className="text-sm text-muted-foreground">No reports on this page.</p>}
          <WellPagination page={page} hasNext={list.data.meta.has_next} pending={list.isFetching || !!editor} onChange={setPage} />
        </>}
      </Card>
      {editor && <ReportEditor key={editor === "create" ? "create" : `${editor.id}-${editor.version}`} wellId={wellId} report={editor === "create" ? undefined : editor} writable={writable} onClose={() => setEditor(undefined)} onSaved={saved} />}
      {!editor && selectedId && detail.isPending && <WellSkeleton />}
      {!editor && selectedId && detail.error && <WellQueryError error={detail.error} retry={() => { void detail.refetch(); }} />}
      {!editor && report && <div className="space-y-3">
        <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => window.print()}>Print / Save as PDF</Button><Button variant="outline" onClick={() => exportJson(report)}>Export JSON</Button>
          {report.status === "draft" && <Button disabled={!writable || detail.isFetching} onClick={() => setEditor(report)}>Edit & refresh capture</Button>}
        </div>
        {report.status === "draft" && <FinalizePanel key={`${report.id}-${report.version}`} wellId={wellId} report={report} writable={writable} onSaved={saved} />}
      </div>}
    </div>
    {!editor && report && <ReportDocument report={report} />}
  </div>;
}

export function DailyReportPage({ wellId }: { wellId: string }) {
  const parsed = dailyReportWellParamsSchema.safeParse({ wellId });
  if (!parsed.success) return <div className="space-y-3 p-6"><p role="alert">Invalid well identifier.</p><Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  return <ReportWorkspace key={wellId} wellId={parsed.data.wellId} />;
}
