import type { DailyReportSnapshot, InventoryAnalyticsResponse } from "validation";
import { packageLabel } from "@/features/inventory/inventory-fields";
import { ReportTable, valueText as v } from "./report-table";

function CostSummary({ label, result }: { label: string; result: InventoryAnalyticsResponse | null }) {
  if (!result) return <p className="text-xs">{label}: no section selected.</p>;
  return <p className="text-xs">{label}: {result.summary.costs.map((row) => `${row.known_cost} ${row.currency}`).join("; ") || "not recorded"} · Unpriced used rows: {result.summary.unpriced_used_rows}</p>;
}

function ScopeDetails({ title, result }: { title: string; result: InventoryAnalyticsResponse | null }) {
  if (!result) return null;
  return <ReportTable title={title} headings={["Product", "Received", "Used", "Backload", "Quantity used", "Known cost"]} rows={result.data.map((row) => ({
    id: row.product.id,
    cells: [row.product.name, row.received, row.used, row.backload,
      row.net_used === null ? "—" : `${row.net_used} ${row.product.package_unit}`,
      row.costs.map((cost) => `${cost.known_cost} ${cost.currency}`).join("; ") + (row.unpriced_used_rows ? " · incomplete" : "") || "—"],
  }))} />;
}

export function ReportInventoryView({ snapshot: s }: { snapshot: DailyReportSnapshot }) {
  const opening = new Map<string, DailyReportSnapshot["movements"][number]>();
  for (const movement of s.movements) {
    const current = opening.get(movement.product_id);
    if (!current || movement.sequence < current.sequence) opening.set(movement.product_id, movement);
  }
  const daily = new Map(s.daily.data.map((row) => [row.product.id, row]));
  const monthly = new Map(s.monthly.data.map((row) => [row.product.id, row]));
  const section = new Map(s.section_consumption?.data.map((row) => [row.product.id, row]) ?? []);
  const cumulative = new Map(s.cumulative.data.map((row) => [row.product.id, row]));
  const products = [...s.closing_stock].sort((a, b) => a.product.code.localeCompare(b.product.code));
  return <section className="space-y-4">
    <ReportTable title="Daily chemical inventory · packages" headings={["Product / package", "Init", "Rec.", "Used", "Backload", "Section used", "Month used", "Cum. used", "Final / last stock", "Daily known cost"]} rows={products.map((stock) => {
      const id = stock.product_id;
      const day = daily.get(id);
      const first = opening.get(id);
      const costs = day?.costs.map((cost) => `${cost.known_cost} ${cost.currency}`).join("; ");
      return { id, cells: [
        `${stock.product.name} · ${packageLabel(stock.product)}`, v(first?.initial_stock), v(day?.received), v(day?.used), v(day?.backload),
        s.section_consumption ? v(section.get(id)?.used ?? "0.000") : "—",
        v(monthly.get(id)?.used ?? "0.000"), v(cumulative.get(id)?.used ?? "0.000"),
        first ? v(stock.final_stock) : `${stock.final_stock} (as of ${stock.report_date})`,
        day?.unpriced_used_rows ? `${costs || "Unknown"} · incomplete` : costs || "—",
      ] };
    })} />
    <div className="space-y-1">
      <CostSummary label="Daily known cost" result={s.daily} />
      <CostSummary label="Month-to-date known cost" result={s.monthly} />
      <CostSummary label="Section-to-date known cost" result={s.section_consumption} />
      <CostSummary label="Cumulative known cost" result={s.cumulative} />
    </div>
    <details className="space-y-3 dmr-screen-only"><summary className="cursor-pointer text-sm font-medium">Additional captured period breakdowns</summary>
      <ScopeDetails title="Daily" result={s.daily} />
      <ScopeDetails title="Selected section" result={s.section_consumption} />
      <ScopeDetails title="Month-to-date" result={s.monthly} />
      <ScopeDetails title="Cumulative" result={s.cumulative} />
    </details>
    <p className="text-xs text-muted-foreground">One row per product with recorded stock through the report date. Missing daily values are not assumed zero. Period totals are recorded sums, not confirmation of missing days. Costs remain separated by currency. Raw movements, receipts/returns by scope, and full analytics remain available in the original captured JSON.</p>
  </section>;
}
