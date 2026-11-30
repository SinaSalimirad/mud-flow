import type { ReactNode } from "react";
export function valueText(value: string | number | null | undefined) {
  if (value == null || value === "") return "—";
  return typeof value === "number" ? value.toLocaleString("en-US", { maximumFractionDigits: 4 }) : value;
}
export function ReportTable({ title, headings, rows }: { title: string; headings: string[]; rows: { id: string; cells: ReactNode[] }[] }) {
  return <section className="dmr-section space-y-2">
    <h3 className="font-semibold">{title}</h3>
    {rows.length ? <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-xs">
      <thead><tr>{headings.map((heading) => <th key={heading} scope="col" className="border bg-muted/50 p-2 font-medium">{heading}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}>{row.cells.map((cell, index) => <td key={headings[index]} className="border p-2 align-top break-words tabular-nums">{cell ?? "—"}</td>)}</tr>)}</tbody>
    </table></div> : <p className="text-xs text-muted-foreground">No recorded data.</p>}
  </section>;
}
export function ReportValues({ title, entries }: { title: string; entries: [string, string | number | null | undefined][] }) {
  return <ReportTable title={title} headings={["Property", "Value"]} rows={entries.map(([label, value]) => ({ id: label, cells: [label, valueText(value)] }))} />;
}
