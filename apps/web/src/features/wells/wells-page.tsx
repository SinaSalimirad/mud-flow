import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Layers, Plus } from "lucide-react";
import { useState } from "react";
import type { WellManagementListQuery } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WellEditor } from "./well-editor";
import { defaultWellFilters, WellFilters } from "./well-filters";
import { WellTable } from "./well-table";
import { WellPagination, WellQueryError, WellSkeleton } from "./well-ui";
import { wellApi } from "./wells.api";

export function WellsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(defaultWellFilters);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const wells = useQuery(wellApi.list({
    ...filters,
    page,
    page_size: 20,
    search: filters.search?.trim() || undefined,
  }));

  function changeFilters(value: Omit<WellManagementListQuery, "page" | "page_size">) {
    setFilters(value);
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">Workspace / <span className="text-foreground">Wells</span></nav>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-semibold tracking-tight">Wells</h1><p className="mt-1 text-sm text-muted-foreground">Manage drilling wells, rigs and engineering workspaces across projects.</p></div>
        <Button onClick={() => setCreating(true)}><Plus /> New well</Button>
      </header>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
          <h2 className="font-semibold">Well directory</h2>
          {wells.data && !wells.error && <p className="text-xs text-muted-foreground">{wells.data.data.length} shown</p>}
        </div>
        <WellFilters value={filters} onChange={changeFilters} fetching={wells.isFetching} refresh={() => { void wells.refetch(); }} />
        {wells.isPending && <WellSkeleton />}
        {wells.error && <div className="p-4"><WellQueryError error={wells.error} retry={() => { void wells.refetch(); }} /></div>}
        {wells.data && !wells.error && (
          <>
            {wells.data.data.length === 0 ? (
              <div className="space-y-3 p-8 text-center">
                <Layers aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                <p className="font-medium">No wells found</p>
                <p className="text-sm text-muted-foreground">Change the filters or create a well.</p>
                <Button variant="outline" onClick={() => changeFilters(defaultWellFilters)}>Reset filters</Button>
              </div>
            ) : <WellTable rows={wells.data.data} />}
            <WellPagination page={page} hasNext={wells.data.meta.has_next} pending={wells.isFetching} onChange={setPage} />
          </>
        )}
      </Card>
      {creating && <WellEditor onClose={() => setCreating(false)} onSaved={(well) => { void navigate({ to: "/wells/$wellId", params: { wellId: well.id } }); }} />}
    </div>
  );
}
