import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Calculator } from "lucide-react";
import { useState } from "react";
import { type HydraulicsPreview, hydraulicsParamsSchema, hydraulicsPreviewSchema } from "validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { drillStringApi } from "@/features/drill-string/drill-string.api";
import { pumpApi } from "@/features/pumps/pump.api";
import { mudPropertyApi } from "@/features/mud-properties/mud-property.api";
import { wellApi } from "@/features/wells/wells.api";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { previewHydraulics } from "./hydraulics.api";
import { HydraulicsResults } from "./hydraulics-results";
import { SnapshotPicker } from "./snapshot-picker";

type Snapshot = { id: string; name: string; revision: number };
function optionalNumber(value: string) {
  if (!value.trim()) return null;
  return /^\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : Number.NaN;
}

function HydraulicWorkspace({ wellId }: { wellId: string }) {
  const well = useQuery(wellApi.detail(wellId));
  const [stringPage, setStringPage] = useState(1);
  const [pumpPage, setPumpPage] = useState(1);
  const [mudPage, setMudPage] = useState(1);
  const [string, setString] = useState<Snapshot>();
  const [pump, setPump] = useState<Snapshot>();
  const [mud, setMud] = useState<Snapshot>();
  const [sample, setSample] = useState("");
  const [tvd, setTvd] = useState("");
  const [surface, setSurface] = useState("");
  const [model, setModel] = useState<HydraulicsPreview["bit_model"]>("unknown");
  const [error, setError] = useState("");
  const strings = useQuery({ ...drillStringApi.list(wellId, stringPage), enabled: !!well.data });
  const pumps = useQuery({ ...pumpApi.list(wellId, pumpPage), enabled: !!well.data });
  const muds = useQuery({ ...mudPropertyApi.list(wellId, mudPage), enabled: !!well.data });
  const samples = useQuery({ ...mudPropertyApi.detail(wellId, mud?.id ?? ""), enabled: !!mud && !!well.data });
  const mutation = useMutation({ mutationFn: (input: HydraulicsPreview) => previewHydraulics(wellId, input) });
  function clearResult() { setError(""); mutation.reset(); }

  function calculate() {
    const input = hydraulicsPreviewSchema.safeParse({
      drill_string_id: string?.id, pump_configuration_id: pump?.id, mud_property_configuration_id: mud?.id,
      sample_position: Number(sample), tvd_m: optionalNumber(tvd), surface_loss_psi: optionalNumber(surface), bit_model: model,
    });
    if (!input.success) { setError(input.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("\n")); return; }
    setError(""); mutation.mutate(input.data);
  }

  if (well.isPending) return <WellSkeleton />;
  if (well.error || !well.data) return <div className="space-y-3 p-6">{well.error && <WellQueryError error={well.error} retry={() => { void well.refetch(); }} />}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  const disabled = mutation.isPending;
  return <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
    <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-xs text-muted-foreground"><Link to="/wells">Wells</Link><span>/</span><Link to="/wells/$wellId" params={{ wellId }}>{well.data.name}</Link><span>/ Hydraulics</span></nav>
    <header><h1 className="text-2xl font-semibold">Hydraulics</h1><p className="text-sm text-muted-foreground">{well.data.name} · Unsaved circulation preview</p></header>
    <Card className="space-y-4 p-4">
      <div><h2 className="font-semibold">Calculation inputs</h2><p className="text-sm text-muted-foreground">Choose matching equipment and fluid revisions explicitly. Current actual wellbore geometry is read on each calculation, including for historical revisions.</p></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <SnapshotPicker label="Drill string & BHA" value={string?.id ?? ""} selected={string} data={strings.data} error={strings.error} pending={strings.isPending} page={stringPage} disabled={disabled} onSelect={(value) => { setString(value); clearResult(); }} onPage={setStringPage} retry={() => { void strings.refetch(); }} />
        <SnapshotPicker label="Mud pumps" value={pump?.id ?? ""} selected={pump} data={pumps.data} error={pumps.error} pending={pumps.isPending} page={pumpPage} disabled={disabled} onSelect={(value) => { setPump(value); clearResult(); }} onPage={setPumpPage} retry={() => { void pumps.refetch(); }} />
        <SnapshotPicker label="Mud properties" value={mud?.id ?? ""} selected={mud} data={muds.data} error={muds.error} pending={muds.isPending} page={mudPage} disabled={disabled} onSelect={(value) => { setMud(value); setSample(""); clearResult(); }} onPage={setMudPage} retry={() => { void muds.refetch(); }} />
      </div>
      {mud && samples.isPending && <WellSkeleton />}
      {mud && samples.error && <WellQueryError error={samples.error} retry={() => { void samples.refetch(); }} />}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="block space-y-1.5 text-sm"><span className="font-medium">Laboratory sample</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={sample} disabled={disabled || !mud || samples.isPending || !!samples.error} onChange={(event) => { setSample(event.target.value); clearResult(); }}>
            <option value="">Select sample</option>
            {samples.data?.samples.map((row, index) => <option key={row.name} value={String(index + 1)}>{row.name} · {row.sample_date} {row.sample_time ?? ""}</option>)}
          </select>
        </label>
        <label className="block space-y-1.5 text-sm"><span className="font-medium">Bottom TVD (m)</span><Input inputMode="decimal" value={tvd} disabled={disabled} placeholder="Optional; verify datum" onChange={(event) => { setTvd(event.target.value); clearResult(); }} /></label>
        <label className="block space-y-1.5 text-sm"><span className="font-medium">Surface loss (psi)</span><Input inputMode="decimal" value={surface} disabled={disabled} placeholder="Unknown if blank" onChange={(event) => { setSurface(event.target.value); clearResult(); }} /></label>
        <label className="block space-y-1.5 text-sm"><span className="font-medium">Bit nozzle correlation</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={model} disabled={disabled} onChange={(event) => {
            const value = event.target.value;
            if (value === "pdc" || value === "conventional" || value === "unknown") { setModel(value); clearResult(); }
          }}><option value="unknown">Not established</option><option value="pdc">PDC (source)</option><option value="conventional">Conventional (source)</option></select>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Use the same flow conditions for recorded tool and surface loss. Blank is unknown, not zero. TVD is entered explicitly and not inferred from MD. Select a nozzle correlation only when applicable.</p>
      {(error || mutation.error) && <p role="alert" className="whitespace-pre-wrap text-sm text-destructive">{error || mutation.error?.message}</p>}
      <Button disabled={disabled || !string || !pump || !mud || !sample || !!samples.error || samples.isPending} onClick={calculate}><Calculator />{disabled ? "Calculating…" : "Calculate preview"}</Button>
    </Card>
    {mutation.isPending && <WellSkeleton />}
    {mutation.data && !mutation.error && <HydraulicsResults result={mutation.data} />}
  </div>;
}

export function HydraulicsPage({ wellId }: { wellId: string }) {
  const parsed = hydraulicsParamsSchema.safeParse({ wellId });
  if (!parsed.success) return <div className="space-y-3 p-6"><p role="alert">Invalid well identifier.</p><Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  return <HydraulicWorkspace key={wellId} wellId={parsed.data.wellId} />;
}
