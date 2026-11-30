import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { type InventoryMovement, type InventoryProduct, inventoryWellParamsSchema } from "validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { projectApi } from "@/features/projects/projects.api";
import { WellPagination, WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { wellApi } from "@/features/wells/wells.api";
import { InventoryAnalytics } from "./inventory-analytics";
import { packageLabel } from "./inventory-fields";
import { inventoryApi } from "./inventory.api";
import { MovementEditor } from "./movement-editor";
import { ProductEditor } from "./product-editor";

function MovementTable({ rows }: { rows: InventoryMovement[] }) {
  return <div className="overflow-x-auto">
    <table className="w-full min-w-[980px] text-left text-sm">
      <thead className="bg-muted/50 text-xs text-muted-foreground"><tr>{["Date / order", "Section", "Product", "Initial", "Received", "Used", "Backload", "Final", "Price / package", "Used cost"].map((heading) => <th key={heading} scope="col" className="p-3">{heading}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id} className="border-b last:border-0">
        <td className="p-3">{row.report_date}<p className="text-xs text-muted-foreground">#{row.sequence}</p></td>
        <td className="p-3">{row.section_label ?? "Unassigned"}</td>
        <td className="p-3">{row.product.name}<p className="text-xs text-muted-foreground">{packageLabel(row.product)}</p></td>
        <td className="p-3 tabular-nums">{row.initial_stock}</td><td className="p-3 tabular-nums">{row.received}</td>
        <td className="p-3 tabular-nums">{row.used}</td><td className="p-3 tabular-nums">{row.backload}</td>
        <td className="p-3 font-medium tabular-nums">{row.final_stock}</td>
        <td className="p-3">{row.unit_price === null ? "—" : `${row.unit_price} ${row.currency}`}</td>
        <td className="p-3 tabular-nums">{row.used_cost === null ? "Unknown" : row.currency ? `${row.used_cost} ${row.currency}` : "No usage"}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

function Workspace({ wellId }: { wellId: string }) {
  const well = useQuery({ ...wellApi.detail(wellId), refetchInterval: 30_000, refetchOnWindowFocus: "always" });
  const project = useQuery({ ...projectApi.detail(well.data?.project_id ?? ""), enabled: !!well.data, refetchInterval: 30_000, refetchOnWindowFocus: "always" });
  const writable = !!well.data && !!project.data && !well.error && !project.error && well.isFetchedAfterMount && project.isFetchedAfterMount && well.data.archived_at === null && project.data.archived_at === null;
  const [tab, setTab] = useState<"inventory" | "analytics">("inventory");
  const [productPage, setProductPage] = useState(1);
  const [movementPage, setMovementPage] = useState(1);
  const [selected, setSelected] = useState<InventoryProduct>();
  const [editor, setEditor] = useState<"product" | "movement">();
  const products = useQuery({ ...inventoryApi.products(wellId, productPage), enabled: !!well.data });
  const movements = useQuery({ ...inventoryApi.movements(wellId, movementPage, selected?.id), enabled: !!well.data });
  const latest = useQuery({ ...inventoryApi.movements(wellId, 1, selected?.id), enabled: !!selected && !!well.data });
  if (well.isPending) return <WellSkeleton />;
  if (well.error || !well.data) return <div className="space-y-3 p-6">{well.error && <WellQueryError error={well.error} retry={() => { void well.refetch(); }} />}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  function select(product?: InventoryProduct) { setSelected(product); setMovementPage(1); }
  return <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
    <nav className="flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb"><Link to="/wells">Wells</Link><span>/</span><Link to="/wells/$wellId" params={{ wellId }}>{well.data.name}</Link><span>/ Product &amp; Inventory</span></nav>
    <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">Product &amp; Inventory</h1><p className="text-sm text-muted-foreground">{well.data.name} · Chemical catalog, stock movements and consumption analytics</p></div><Button disabled={!writable} onClick={() => { setTab("inventory"); setEditor("product"); }}><Plus /> New product</Button></header>
    {!writable && <Card className="space-y-2 p-4"><p className="font-medium">Read-only workspace</p><p className="text-sm text-muted-foreground">The well and project must both be available and verified before writing.</p>{project.error && <Button variant="outline" onClick={() => { void project.refetch(); }}>Retry project lookup</Button>}</Card>}
    <div className="flex flex-wrap gap-2" aria-label="Inventory views">
      <Button variant={tab === "inventory" ? "default" : "outline"} aria-pressed={tab === "inventory"} onClick={() => setTab("inventory")}>Stock &amp; catalog</Button>
      <Button variant={tab === "analytics" ? "default" : "outline"} aria-pressed={tab === "analytics"} onClick={() => setTab("analytics")}>Consumption analytics</Button>
    </div>
    {tab === "analytics" ? <InventoryAnalytics wellId={wellId} /> :
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(245px,1fr)_minmax(0,3fr)]">
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b p-4"><h2 className="font-semibold">Product catalog</h2><Button size="sm" variant="outline" onClick={() => select()}>All</Button></div>
        {products.isPending && <WellSkeleton />}
        {products.error && <WellQueryError error={products.error} retry={() => { void products.refetch(); }} />}
        {products.data && !products.error && <>
          {!products.data.data.length && <p className="p-4 text-sm text-muted-foreground">No products on this page.</p>}
          <ul className="divide-y">{products.data.data.map((product) => <li key={product.id}><button type="button" aria-pressed={selected?.id === product.id} className={`w-full space-y-1 p-4 text-left hover:bg-accent ${selected?.id === product.id ? "bg-primary/10" : ""}`} onClick={() => select(product)}><p className="break-words font-medium">{product.name}</p><p className="text-xs text-muted-foreground">{product.code} · {packageLabel(product)} · {product.origin}</p></button></li>)}</ul>
          <WellPagination page={productPage} hasNext={products.data.meta.has_next} pending={products.isFetching} onChange={setProductPage} />
        </>}
      </Card>
      <div className="min-w-0 space-y-4">
        {selected && <Card className="space-y-2 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{selected.name}</h2><p className="text-xs text-muted-foreground">{selected.code} · {packageLabel(selected)} · SG {selected.sg ?? "—"}</p></div><Button disabled={!writable || latest.isFetching || !latest.data || !!latest.error} onClick={() => setEditor("movement")}><Plus /> Record movement</Button></div>
          {latest.isPending && <WellSkeleton />}{latest.error && <WellQueryError error={latest.error} retry={() => { void latest.refetch(); }} />}
          {latest.data && !latest.error && <p className="text-sm">Latest stock: <strong>{latest.data.data[0]?.final_stock ?? "Not recorded"}</strong>{latest.data.data[0] ? ` packages · ${latest.data.data[0].report_date}` : ""}</p>}
        </Card>}
        <Card className="overflow-hidden"><div className="flex items-center justify-between gap-2 border-b p-4"><h2 className="font-semibold">Stock history {selected ? `· ${selected.name}` : "· All products"}</h2><Button size="sm" variant="outline" onClick={() => { void movements.refetch(); if (selected) void latest.refetch(); }}>Refresh</Button></div>
          {movements.isPending && <WellSkeleton />}{movements.error && <WellQueryError error={movements.error} retry={() => { void movements.refetch(); }} />}
          {movements.data && !movements.error && <>
            {!movements.data.data.length ? <p className="p-4 text-sm text-muted-foreground">No stock records yet. Select a product to record a movement.</p> : <MovementTable rows={movements.data.data} />}
            <WellPagination page={movementPage} hasNext={movements.data.meta.has_next} pending={movements.isFetching} onChange={setMovementPage} />
          </>}
          <p className="p-3 text-xs text-muted-foreground">Quantities are package counts. Missing dates are not assumed to represent zero activity. Section labels preserve their recorded values.</p>
        </Card>
      </div>
    </div>}
    {editor === "product" && <ProductEditor wellId={wellId} writable={writable} onClose={() => setEditor(undefined)} onSaved={(product) => { select(product); setEditor(undefined); }} />}
    {editor === "movement" && selected && latest.data && <MovementEditor wellId={wellId} product={selected} previous={latest.data.data[0]} writable={writable} onClose={() => setEditor(undefined)} onSaved={() => { setMovementPage(1); setEditor(undefined); }} />}
  </div>;
}

export function InventoryPage({ wellId }: { wellId: string }) {
  const result = inventoryWellParamsSchema.safeParse({ wellId });
  if (!result.success) return <div className="space-y-3 p-6"><p role="alert">Invalid well identifier.</p><Link to="/wells" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div>;
  return <Workspace key={wellId} wellId={result.data.wellId} />;
}
