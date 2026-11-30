import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Layers, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WellEditor } from "@/features/wells/well-editor";
import { WellArchiveLabels, WellPagination, WellQueryError, WellSkeleton, WellStatusLabel } from "@/features/wells/well-ui";
import { wellApi } from "@/features/wells/wells.api";

export function ProjectWells({ projectId, archived }: { projectId: string; archived: boolean }) {
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const wells = useQuery(wellApi.list({ page, page_size: 20, project_id: projectId, archive: "all" }));

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-semibold"><Layers className="size-4 text-primary" /> Associated wells</h2>
          <p className="mt-1 text-sm text-muted-foreground">View all associated wells, including archived records.</p>
        </div>
        <Button size="sm" disabled={archived} onClick={() => setCreating(true)}><Plus /> New well</Button>
      </div>
      {archived && <p className="border-b p-4 text-sm text-muted-foreground">This project is archived. Its wells remain readable but cannot be modified.</p>}
      {wells.isPending && <WellSkeleton />}
      {wells.error && <div className="p-4"><WellQueryError error={wells.error} retry={() => { void wells.refetch(); }} /></div>}
      {wells.data && !wells.error && (
        <>
          {!wells.data.data.length && <div className="space-y-2 p-6 text-center"><Layers className="mx-auto size-6 text-muted-foreground" /><p className="text-sm font-medium">No associated wells</p></div>}
          <ul className="divide-y">
            {wells.data.data.map((well) => (
              <li key={well.id}>
                <Link to="/wells/$wellId" params={{ wellId: well.id }} className="flex items-center gap-3 p-4 hover:bg-accent">
                  <Layers className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="break-words font-medium">{well.name}</p>
                    <p className="text-xs text-muted-foreground">{well.rig_name}</p>
                    <div className="flex flex-wrap gap-1"><WellStatusLabel status={well.status} /><WellArchiveLabels archived={well.archived_at !== null} parentArchived={well.project_archived_at !== null} /></div>
                  </div>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <WellPagination page={page} hasNext={wells.data.meta.has_next} pending={wells.isFetching} onChange={setPage} />
        </>
      )}
      {creating && !archived && <WellEditor projectId={projectId} onClose={() => setCreating(false)} onSaved={(well) => { void navigate({ to: "/wells/$wellId", params: { wellId: well.id } }); }} />}
    </Card>
  );
}
