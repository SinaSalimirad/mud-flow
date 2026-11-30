import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { inventoryWellParamsSchema } from "validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { projectApi } from "@/features/projects/projects.api";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { wellApi } from "@/features/wells/wells.api";
import { InventoryAnalytics } from "./inventory-analytics";
import { InventoryDailyGrid } from "./inventory-daily-grid";
import { ProductEditor } from "./product-editor";

function Workspace({ wellId }: { wellId: string }) {
  const well = useQuery({ ...wellApi.detail(wellId), refetchInterval: 30000, refetchOnWindowFocus: "always" });
  const project = useQuery({ ...projectApi.detail(well.data?.project_id ?? ""), enabled: !!well.data, refetchInterval: 30000, refetchOnWindowFocus: "always" });
  const writable = !!well.data && !!project.data && !well.error && !project.error && well.isFetchedAfterMount && project.isFetchedAfterMount && well.data.archived_at === null && project.data.archived_at === null;
  const [analytics, setAnalytics] = useState(false);
  const [creating, setCreating] = useState(false);
  if (well.isPending) return <WellSkeleton />;
  if (well.error || !well.data) return <div className="space-y-3 p-6">{well.error && <WellQueryError error={well.error} retry={() => { void well.refetch(); }} />}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  return <div className="mx-auto max-w-[1680px] min-w-0 space-y-5 p-4 md:p-6">
    <nav className="flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb"><Link to="/wells">Wells</Link><span>/</span><Link to="/wells/$wellId" params={{ wellId }}>{well.data.name}</Link><span>/ Product &amp; Inventory</span></nav>
    <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">Product &amp; Inventory</h1><p className="text-sm text-muted-foreground">{well.data.name} · Daily chemical inventory and consumption</p></div><Button disabled={!writable} onClick={() => setCreating(true)}><Plus /> New product</Button></header>
    {!writable && <Card className="space-y-2 p-4"><p className="font-medium">Read-only workspace</p><p className="text-sm text-muted-foreground">The well and project must both be available and verified before writing.</p>{project.error && <Button variant="outline" onClick={() => { void project.refetch(); }}>Retry project lookup</Button>}</Card>}
    <InventoryDailyGrid wellId={wellId} writable={writable} />
    <Button variant="outline" aria-expanded={analytics} onClick={() => setAnalytics(!analytics)}>{analytics ? "Hide" : "Show"} additional consumption analytics</Button>
    {analytics && <InventoryAnalytics wellId={wellId} />}
    {creating && <ProductEditor wellId={wellId} writable={writable} onClose={() => setCreating(false)} onSaved={() => setCreating(false)} />}
  </div>;
}

export function InventoryPage({ wellId }: { wellId: string }) {
  const result = inventoryWellParamsSchema.safeParse({ wellId });
  if (!result.success) return <div className="space-y-3 p-6"><p role="alert">Invalid well identifier.</p><Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  return <Workspace key={wellId} wellId={result.data.wellId} />;
}
