import type { DailyReportSnapshot, InventoryAnalyticsResponse } from "validation";
import { packageLabel } from "@/features/inventory/inventory-fields";
import { ReportTable, valueText as v } from "./report-table";

function Analytics({ title, result }: { title: string; result: InventoryAnalyticsResponse | null }) {
  if (!result) return <p className="text-sm text-muted-foreground">{title}: no section selected.</p>;
  return <section className="space-y-2">
    <ReportTable title={title} headings={["Product", "Received", "Used", "Backload", "Quantity used", "Known cost"]} rows={result.data.map((row) => ({
      id: row.product.id, cells: [row.product.name, row.received, row.used, row.backload, row.net_used === null ? "—" : `${row.net_used} ${row.product.package_unit}`,
        row.costs.map((cost) => `${cost.known_cost} ${cost.currency}`).join("; ") + (row.unpriced_used_rows ? " · incomplete" : "") || "—"],
    }))} />
    <p className="text-xs">Known costs: {result.summary.costs.map((row) => `${row.known_cost} ${row.currency}`).join("; ") || "not recorded"} · Unpriced used rows: {result.summary.unpriced_used_rows} · Unassigned usage rows: {result.summary.unassigned_used_rows}</p>
  </section>;
}

export function ReportInventoryView({ snapshot: s }: { snapshot: DailyReportSnapshot }) {
  return <section className="space-y-4">
    <ReportTable title="Daily chemical movements · packages" headings={["Product", "Section", "Opening", "Received", "Used", "Backload", "Closing", "Used cost"]} rows={s.movements.map((row) => ({ id: row.id, cells: [row.product.name, v(row.section_label), row.initial_stock, row.received, row.used, row.backload, row.final_stock, row.used_cost === null ? "Unknown" : row.currency ? `${row.used_cost} ${row.currency}` : "No usage"] }))} />
    <ReportTable title="Closing stock as recorded through report date" headings={["Product", "Package", "Latest movement date", "Stock (packages)"]} rows={s.closing_stock.map((row) => ({ id: row.product_id, cells: [row.product.name, packageLabel(row.product), row.report_date, row.final_stock] }))} />
    <Analytics title="Daily consumption" result={s.daily} />
    <Analytics title="Month-to-date consumption" result={s.monthly} />
    <Analytics title="Selected section-to-date consumption" result={s.section_consumption} />
    <Analytics title="Cumulative well consumption through report date" result={s.cumulative} />
    <p className="text-xs text-muted-foreground">Quantities are recorded packages per product; no mixed-unit or mixed-currency totals. Missing records do not establish zero usage. Stock dates can precede the report date.</p>
  </section>;
}
