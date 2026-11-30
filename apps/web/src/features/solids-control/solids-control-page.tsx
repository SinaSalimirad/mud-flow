import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { GitBranch, Plus, Database } from "lucide-react";
import { useState } from "react";
import { type SolidsControlConfiguration, solidsControlWellParamsSchema } from "validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { projectApi } from "@/features/projects/projects.api";
import { WellPagination, WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { wellApi } from "@/features/wells/wells.api";
import { SolidsControlEditor } from "./solids-control-editor";
import { SolidsControlResults } from "./solids-control-results";
import { solidsControlApi } from "./solids-control.api";

function SolidsControlSnapshot({ record, writable, onRevision, openSnapshot }: {
  record: SolidsControlConfiguration;
  writable: boolean;
  onRevision: () => void;
  openSnapshot: (id: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-4">
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-lg font-semibold">{record.name}</h2>
            <p className="text-xs text-muted-foreground">Revision {record.revision} · {record.successor_id ? "Historical" : "Chain tip"} · {new Date(record.created_at).toLocaleString()}</p>
          </div>
          <Button variant="outline" disabled={!writable || record.successor_id !== null} onClick={onRevision}><GitBranch /> New revision</Button>
        </div>
        {record.description && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{record.description}</p>}
        <div className="flex flex-wrap gap-2">
          {record.supersedes_id && <Button size="sm" variant="outline" onClick={() => { if (record.supersedes_id) openSnapshot(record.supersedes_id); }}>Previous revision</Button>}
          {record.successor_id && <Button size="sm" variant="outline" onClick={() => { if (record.successor_id) openSnapshot(record.successor_id); }}>Next revision</Button>}
        </div>
      </Card>
      <SolidsControlResults snapshot={record} />
    </div>
  );
}

function SolidsControlWorkspace({ wellId }: { wellId: string }) {
  const well = useQuery({ ...wellApi.detail(wellId), refetchOnWindowFocus: "always", refetchInterval: 30_000 });
  const parent = useQuery({
    ...projectApi.detail(well.data?.project_id ?? ""),
    enabled: !!well.data,
    refetchOnWindowFocus: "always",
    refetchInterval: 30_000,
  });
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>();
  const [editor, setEditor] = useState<{ snapshot?: SolidsControlConfiguration }>();
  const list = useQuery({ ...solidsControlApi.list(wellId, page), enabled: !!well.data });
  const id = selectedId ?? list.data?.data[0]?.id;
  const detail = useQuery({ ...solidsControlApi.detail(wellId, id ?? ""), enabled: !!id && !!well.data });
  const writable = !!well.data && !!parent.data && !well.error && !parent.error &&
    well.isFetchedAfterMount && parent.isFetchedAfterMount &&
    well.data.archived_at === null && parent.data.archived_at === null;

  if (well.isPending) return <WellSkeleton />;
  if (well.error || !well.data) return <div className="space-y-3 p-6">
    {well.error && <WellQueryError error={well.error} retry={() => { void well.refetch(); }} />}
    <Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link>
  </div>;

  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <Link to="/wells" className="hover:text-foreground">Wells</Link><span>/</span>
        <Link to="/wells/$wellId" params={{ wellId }} className="hover:text-foreground">{well.data.name}</Link><span>/</span>
        <span className="text-foreground">Solids Control</span>
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-semibold tracking-tight">Solids Control</h1><p className="text-sm text-muted-foreground">{well.data.name} · Equipment, screen designations and usage hours</p></div>
        <Button disabled={!writable} onClick={() => setEditor({})}><Plus /> New configuration</Button>
      </header>
      {!writable && <Card className="space-y-2 p-4">
        <p className="font-medium">Read-only workspace</p>
        <p className="text-sm text-muted-foreground">The well and project must be verified and available before saving a configuration or revision.</p>
        {parent.error && <Button variant="outline" onClick={() => { void parent.refetch(); }}>Retry project lookup</Button>}
      </Card>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(245px,1fr)_minmax(0,3fr)]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b p-4">
            <h2 className="font-semibold">Configuration history</h2>
            <Button size="sm" variant="outline" disabled={list.isFetching} onClick={() => { void list.refetch(); if (id) void detail.refetch(); }}>Refresh</Button>
          </div>
          {list.isPending && <WellSkeleton />}
          {list.error && <div className="p-3"><WellQueryError error={list.error} retry={() => { void list.refetch(); }} /></div>}
          {list.data && !list.error && <>
            {!list.data.data.length && <div className="space-y-2 p-6 text-center"><Database className="mx-auto size-6 text-muted-foreground" /><p className="text-sm">No configurations on this page.</p></div>}
            <ul className="divide-y">
              {list.data.data.map((row) => <li key={row.id}>
                <button type="button" aria-pressed={id === row.id} onClick={() => setSelectedId(row.id)}
                  className={`w-full space-y-1 p-4 text-left hover:bg-accent ${id === row.id ? "bg-primary/10" : ""}`}>
                  <p className="break-words font-medium">{row.name}</p>
                  <p className="text-xs text-muted-foreground">Revision {row.revision} · {new Date(row.created_at).toLocaleDateString()}</p>
                </button>
              </li>)}
            </ul>
            <WellPagination page={page} hasNext={list.data.meta.has_next} pending={list.isFetching} onChange={(next) => { setSelectedId(undefined); setPage(next); }} />
          </>}
        </Card>
        <div className="min-w-0">
          {id && detail.isPending && <WellSkeleton />}
          {id && detail.error && <WellQueryError error={detail.error} retry={() => { void detail.refetch(); }} />}
          {id && detail.data && !detail.error && <SolidsControlSnapshot key={id} record={detail.data} writable={writable} onRevision={() => setEditor({ snapshot: detail.data })} openSnapshot={setSelectedId} />}
          {!id && !list.isPending && !list.error && <Card className="space-y-2 p-6"><h2 className="font-semibold">Configure solids control equipment</h2><p className="text-sm text-muted-foreground">Record equipment, screens and usage hours. Previous revisions remain readable.</p></Card>}
        </div>
      </div>
      {editor && <SolidsControlEditor wellId={wellId} snapshot={editor.snapshot} writable={writable} onClose={() => setEditor(undefined)} onSaved={(record) => { setPage(1); setSelectedId(record.id); setEditor(undefined); }} />}
    </div>
  );
}

export function SolidsControlPage({ wellId }: { wellId: string }) {
  const parsed = solidsControlWellParamsSchema.safeParse({ wellId });
  if (!parsed.success) return <div className="space-y-3 p-6"><p role="alert">Invalid well identifier.</p><Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  return <SolidsControlWorkspace key={wellId} wellId={parsed.data.wellId} />;
}
