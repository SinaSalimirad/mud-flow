import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { type InventoryAnalyticsQuery, type InventoryAnalyticsResponse, inventoryAnalyticsQuerySchema, inventoryAnalyticsScopes } from "validation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { WellPagination, WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { programApi } from "@/features/wellbore/wellbore.api";
import { InventoryField, packageLabel, sectionLabel } from "./inventory-fields";
import { inventoryApi } from "./inventory.api";

const scopeLabels = {
  monthly: "Monthly",
  section: "By hole section",
  total: "Total well",
  period: "Custom date range",
};
type Scope = InventoryAnalyticsQuery["scope"];

function Costs({ costs, missing }: { costs: InventoryAnalyticsResponse["summary"]["costs"]; missing: number }) {
  return <div className="space-y-1">
    {costs.map((row) => <p key={row.currency} className="break-all tabular-nums">{row.known_cost} {row.currency}</p>)}
    {!costs.length && <p className="text-muted-foreground">No priced records</p>}
    {missing > 0 && <p className="text-xs text-muted-foreground">{missing} consumed rows unpriced · full cost unknown</p>}
  </div>;
}

function Summary({ data }: { data: InventoryAnalyticsResponse["summary"] }) {
  return <div className="grid gap-3 sm:grid-cols-3">
    <Card className="space-y-1 p-3"><p className="text-xs text-muted-foreground">Recorded movements</p><p className="text-xl font-semibold tabular-nums">{data.movement_count}</p></Card>
    <Card className="space-y-1 p-3"><p className="text-xs text-muted-foreground">Unassigned usage rows</p><p className="text-xl font-semibold tabular-nums">{data.unassigned_used_rows}</p></Card>
    <Card className="min-w-0 space-y-1 p-3"><p className="text-xs text-muted-foreground">Known consumption cost · all matching records</p><Costs costs={data.costs} missing={data.unpriced_used_rows} /></Card>
  </div>;
}

function ConsumptionTable({ data }: { data: InventoryAnalyticsResponse["data"] }) {
  return <div className="overflow-x-auto rounded-md border">
    <table className="w-full min-w-[980px] text-left text-sm">
      <thead className="bg-muted/50 text-xs text-muted-foreground">
        <tr>{["Product / package", "Received", "Used", "Backload", "Net quantity used", "Unassigned used", "Known cost"].map((heading) => <th key={heading} scope="col" className="p-3 font-medium">{heading}</th>)}</tr>
      </thead>
      <tbody>{data.map((row) => <tr key={row.product.id} className="border-b last:border-0">
        <td className="p-3"><p className="font-medium">{row.product.name}</p><p className="text-xs text-muted-foreground">{row.product.code} · {packageLabel(row.product)}</p></td>
        <td className="p-3 tabular-nums">{row.received}</td><td className="p-3 font-medium tabular-nums">{row.used}</td>
        <td className="p-3 tabular-nums">{row.backload}</td>
        <td className="p-3 tabular-nums">{row.net_used === null ? "—" : `${row.net_used} ${row.product.package_unit}`}</td>
        <td className="p-3 tabular-nums">{row.unassigned_used}</td>
        <td className="p-3 text-xs"><Costs costs={row.costs} missing={row.unpriced_used_rows} /></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

export function InventoryAnalytics({ wellId }: { wellId: string }) {
  const [scope, setScope] = useState<Scope>("total");
  const [month, setMonth] = useState("");
  const [section, setSection] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const sections = useQuery({ ...programApi.list(wellId), enabled: scope === "section" });
  const input: InventoryAnalyticsQuery = {
    scope, page, page_size: 20,
    ...(scope === "monthly" ? { month } : scope === "section" ? { section_id: section } : scope === "period" ? { from, to } : {}),
  };
  const parsed = inventoryAnalyticsQuerySchema.safeParse(input);
  const valid = parsed.success && (scope !== "section" || (!sections.isPending && !sections.error &&
    (section === "unassigned" || !!sections.data?.some((row) => row.id === section))));
  const result = useQuery({ ...inventoryApi.analytics(wellId, input), enabled: valid });

  return <Card className="space-y-4 p-4">
    <div><h2 className="text-lg font-semibold">Consumption analytics</h2><p className="text-sm text-muted-foreground">Recorded chemical movements across months, hole sections or the entire well.</p></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block space-y-1.5 text-sm"><span className="font-medium">Reporting scope</span>
        <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={scope} onChange={(event) => {
          const selected = inventoryAnalyticsScopes.find((option) => option === event.target.value);
          if (selected) { setScope(selected); setPage(1); }
        }}>{inventoryAnalyticsScopes.map((option) => <option key={option} value={option}>{scopeLabels[option]}</option>)}</select>
      </label>
      {scope === "monthly" && <label className="block space-y-1.5 text-sm"><span className="font-medium">Calendar month</span><Input type="month" value={month} onChange={(event) => { setMonth(event.target.value); setPage(1); }} /></label>}
      {scope === "section" && <label className="block space-y-1.5 text-sm"><span className="font-medium">Hole section</span>
        <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={section} disabled={sections.isPending || !!sections.error} onChange={(event) => { setSection(event.target.value); setPage(1); }}>
          <option value="">Select a section</option><option value="unassigned">Unassigned / unknown</option>
          {sections.data?.map((row) => <option key={row.id} value={row.id}>{sectionLabel(row)}</option>)}
        </select>
      </label>}
      {scope === "period" && <>
        <InventoryField label="From (inclusive)" date value={from} onChange={(value) => { setFrom(value); setPage(1); }} />
        <InventoryField label="To (inclusive)" date value={to} onChange={(value) => { setTo(value); setPage(1); }} />
      </>}
    </div>
    {scope === "section" && sections.isPending && <WellSkeleton />}
    {scope === "section" && sections.error && <WellQueryError error={sections.error} retry={() => { void sections.refetch(); }} />}
    {!valid && <p className="text-sm text-muted-foreground">Select a valid reporting scope and period or section.</p>}
    {valid && result.isPending && <WellSkeleton />}
    {valid && result.error && <WellQueryError error={result.error} retry={() => { void result.refetch(); }} />}
    {valid && result.data && !result.error && <>
      <Summary data={result.data.summary} />
      {result.data.data.length ? <ConsumptionTable data={result.data.data} /> : <p className="text-sm text-muted-foreground">No recorded movements on this page.</p>}
      <WellPagination page={page} hasNext={result.data.meta.has_next} pending={result.isFetching} onChange={setPage} />
    </>}
    <p className="text-xs text-muted-foreground">Received, used and backload are package counts per product. Unlike units are not added together. Net quantity is shown only when the package quantity is defined. Unassigned usage is included in month and well totals, not attributed to a hole section. Missing days are not verified zero consumption; costs are known subtotals by currency.</p>
  </Card>;
}
