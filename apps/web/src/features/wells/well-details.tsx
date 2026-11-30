import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Archive, ArchiveRestore, Calendar, ChevronLeft, Compass, Factory, Layers, Pencil, Waves } from "lucide-react";
import { useState } from "react";
import { type WellSelect, wellParamsSchema } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { projectApi } from "@/features/projects/projects.api";
import { WellEditor } from "./well-editor";
import { WellEngineeringModules } from "./well-engineering-modules";
import { WellLifecycleDialog } from "./well-lifecycle-dialog";
import { WellArchiveLabels, WellQueryError, WellSkeleton, WellStatusLabel } from "./well-ui";
import { wellApi } from "./wells.api";

function WellOverview({ well }: { well: WellSelect }) {
  const metrics = [
    { name: "Rig name", value: well.rig_name, icon: Factory },
    { name: "Well type", value: well.well_type, icon: Compass },
    { name: "Rig type", value: well.rig_type, icon: Layers },
    { name: "Spud date", value: well.spud_date, icon: Calendar },
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({ name, value, icon: Icon }) => (
          <Card key={name} className="min-w-0 space-y-2 p-3 sm:p-4">
            <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
            <p className="text-xs text-muted-foreground">{name}</p>
            <p className="break-words text-base font-semibold tabular-nums">{value}</p>
          </Card>
        ))}
      </div>
      {well.rig_type === "offshore" && (
        <Card className="space-y-2 p-4">
          <h2 className="flex items-center gap-2 font-medium"><Waves className="size-4 text-primary" /> Water depth</h2>
          <p className="text-xl font-semibold tabular-nums">{well.water_depth ?? "Not recorded"}</p>
          <p className="text-xs text-muted-foreground">Stored value; historical unit not established.</p>
        </Card>
      )}
    </>
  );
}

function WellDetailsContent({ wellId }: { wellId: string }) {
  const wellQuery = useQuery(wellApi.detail(wellId));
  const record = wellQuery.data;
  const parent = useQuery({ ...projectApi.detail(record?.project_id ?? ""), enabled: !!record });
  const [editing, setEditing] = useState(false);
  const [lifecycleWell, setLifecycleWell] = useState<WellSelect>();

  if (wellQuery.isPending) return <WellSkeleton />;
  if (wellQuery.error || !record) return <div className="p-6">{wellQuery.error && <WellQueryError error={wellQuery.error} retry={() => { void wellQuery.refetch(); }} />}</div>;

  const archived = record.archived_at !== null;
  const parentArchived = parent.data?.archived_at != null;
  const parentUnavailable = !parent.data || !!parent.error || parentArchived;
  const unavailable = archived || parentUnavailable;

  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link to="/wells" className="inline-flex items-center gap-1 hover:text-foreground"><ChevronLeft className="size-4" /> Wells</Link>
        {parent.data && <><span>/</span><Link to="/projects/$projectId" params={{ projectId: record.project_id }} className="hover:text-foreground">{parent.data.name}</Link></>}
        <span>/</span><span className="text-foreground">{record.name}</span>
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-semibold tracking-tight">{record.name}</h1>
            <WellStatusLabel status={record.status} />
            <WellArchiveLabels archived={archived} parentArchived={parentArchived} />
          </div>
          <p className="text-sm text-muted-foreground">{parent.data?.name ?? "Project"} · <span className="capitalize">{record.designation}</span> well</p>
        </div>
        <Button variant="outline" disabled={unavailable} onClick={() => setEditing(true)}><Pencil /> Edit well</Button>
      </header>
      {parent.isPending && <p role="status" className="text-sm text-muted-foreground">Verifying parent project…</p>}
      {parent.error && <WellQueryError error={parent.error} retry={() => { void parent.refetch(); }} />}
      {unavailable && <Card className="space-y-1 p-4"><h2 className="font-medium">Read-only well</h2><p className="text-sm text-muted-foreground">{parentArchived ? "Restore the parent project before modifying or restoring this well." : archived ? "This well is archived. Its engineering records are preserved." : "Parent availability must be verified before changes are allowed."}</p></Card>}
      <WellOverview well={record} />
      <WellEngineeringModules well={{ id: record.id, name: record.name, project_name: parent.data?.name ?? "" }} unavailable={unavailable} />
      <Card className="space-y-3 p-4">
        <h2 className="font-semibold">Archive lifecycle</h2>
        <p className="text-sm text-muted-foreground">Archiving preserves operational status, engineering data and the well name. It does not archive the parent project.</p>
        {record.archived_at && <p className="text-xs text-muted-foreground">Archived at {new Date(record.archived_at).toLocaleString()}</p>}
        <Button variant="outline" disabled={parentUnavailable} onClick={() => setLifecycleWell(record)}>
          {archived ? <ArchiveRestore /> : <Archive />}{archived ? "Restore well" : "Archive well"}
        </Button>
      </Card>
      {editing && !unavailable && <WellEditor well={record} projectName={parent.data?.name} onClose={() => setEditing(false)} />}
      {lifecycleWell && <WellLifecycleDialog well={lifecycleWell} onClose={() => setLifecycleWell(undefined)} />}
    </div>
  );
}

export function WellDetails({ wellId }: { wellId: string }) {
  const parsed = wellParamsSchema.safeParse({ wellId });
  if (!parsed.success) return <div className="space-y-3 p-6"><p role="alert">Invalid well identifier.</p><Link to="/wells" className="text-primary underline">Back to wells</Link></div>;
  return <WellDetailsContent key={parsed.data.wellId} wellId={parsed.data.wellId} />;
}
