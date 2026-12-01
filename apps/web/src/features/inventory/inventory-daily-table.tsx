import type { InventoryGridRow } from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { packageLabel } from "./inventory-fields";
import type { GridDraft, GridEntry } from "./inventory-grid-form";

function display(value: number | string | null) {
  return value === null ? "—" : typeof value === "number" ? String(value) : value.replace(/\.000$/, "").replace(/(\.\d*?)0+$/, "$1");
}

function EntryInput({ label, value, disabled, numeric = true, onChange }: { label: string; value: string; disabled: boolean; numeric?: boolean; onChange: (value: string) => void }) {
  return <Input aria-label={label} title={label} inputMode={numeric ? "decimal" : "text"} className="h-8 min-w-[78px] px-2 text-right tabular-nums" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} />;
}
function NumberCell({ value }: { value: number | string | null }) {
  return <td className="border-r p-2 text-right tabular-nums">{display(value)}</td>;
}
export function DailyInventoryTable({ rows, draft, editing, pending, onChange, onRemove }: {
  rows: InventoryGridRow[]; draft: GridDraft; editing: boolean; pending: boolean;
  onChange: (id: string, key: keyof GridEntry, value: string) => void; onRemove: (id: string) => void;
}) {
  return <div className="max-h-[70vh] overflow-auto rounded-md border">
    <table className="w-full min-w-[1680px] border-collapse text-sm">
      <thead className="sticky top-0 z-10 bg-muted text-xs text-muted-foreground">
        <tr className="border-b">
          <th rowSpan={2} className="border-r p-2 text-center" scope="col">No.</th>
          <th rowSpan={2} className="sticky left-0 z-20 min-w-48 border-r bg-muted p-2 text-left" scope="col">Product name</th>
          <th rowSpan={2} className="min-w-24 border-r p-2 text-center" scope="col">Package</th>
          <th rowSpan={2} className="min-w-28 border-r p-2 text-center" scope="col">Unit price / currency</th>
          <th rowSpan={2} className="min-w-24 border-r p-2 text-right" scope="col">Initial stock</th>
          <th colSpan={3} className="border-r p-2 text-center" scope="colgroup">Daily</th>
          <th rowSpan={2} className="min-w-24 border-r p-2 text-right" scope="col">Section used</th>
          <th colSpan={3} className="border-r p-2 text-center" scope="colgroup">Monthly</th>
          <th colSpan={3} className="border-r p-2 text-center" scope="colgroup">Cumulative</th>
          <th rowSpan={2} className="min-w-24 border-r p-2 text-right" scope="col">Final stock</th>
          <th rowSpan={2} className="min-w-28 border-r p-2 text-right" scope="col">Daily cost (known)</th>
          {editing && <th rowSpan={2} className="p-2 text-center" scope="col">Actions</th>}
        </tr>
        <tr className="border-b">
          {["daily", "month", "total"].flatMap((group) => ["Rec.", "Used", "Backload"].map((label) => <th key={group + label} scope="col" className="min-w-20 border-r p-2 text-right">{label}</th>))}
        </tr>
      </thead>
      <tbody>{rows.map((row, index) => {
        const id = row.product.id;
        const entry = draft[id];
        const editable = editing && row.can_append;
        const cell = (key: "received" | "used" | "backload") => <td key={key} className={`border-r p-2 text-right ${key === "backload" ? "" : "bg-amber-100/70 dark:bg-amber-400/10"}`}>
          <div className="tabular-nums">{display(row[key])}</div>
          {editable && <EntryInput label={`${row.product.name}: additional ${key}`} value={entry?.[key] ?? ""} disabled={pending} onChange={(value) => onChange(id, key, value)} />}
        </td>;
        return <tr key={id} className={`border-b last:border-b-0 ${entry ? "bg-primary/5" : ""}`}>
          <td className="border-r p-2 text-center text-muted-foreground">{index + 1}</td>
          <th scope="row" className="sticky left-0 z-[1] border-r bg-background p-2 text-left font-medium">
            <p>{row.product.name}</p><p className="text-xs font-normal text-muted-foreground">{row.product.code}</p>
            {!row.can_append && <p className="text-xs font-normal text-muted-foreground">Historical · read-only</p>}
            {row.previous_day_missing && <p className="text-xs font-normal text-amber-600">Previous day missing</p>}
          </th>
          <td className="border-r p-2 text-center">{packageLabel(row.product)}</td>
          <td className="border-r p-2 text-center">
            {editable ? <div className="space-y-1"><EntryInput label={`${row.product.name}: price per package`} value={entry?.unit_price ?? ""} disabled={pending} onChange={(value) => onChange(id, "unit_price", value)} /><EntryInput label={`${row.product.name}: currency`} value={entry?.currency ?? ""} numeric={false} disabled={pending} onChange={(value) => onChange(id, "currency", value)} /></div> : <span title="Recorded unit prices are not included in the daily grid response">—</span>}
          </td>
          <td className="border-r p-2 text-right tabular-nums">
            {editable && row.latest_id === null ? <EntryInput label={`${row.product.name}: first opening stock`} value={entry?.initial_stock ?? ""} disabled={pending} onChange={(value) => onChange(id, "initial_stock", value)} /> : display(row.initial_stock)}
            {row.previous_stock_date && <p className="text-[10px] text-muted-foreground">{row.previous_stock_date}</p>}
          </td>
          {cell("received")}{cell("used")}{cell("backload")}
          <NumberCell value={row.section_used} />
          <NumberCell value={row.monthly_received} /><NumberCell value={row.monthly_used} /><NumberCell value={row.monthly_backload} />
          <NumberCell value={row.cumulative_received} /><NumberCell value={row.cumulative_used} /><NumberCell value={row.cumulative_backload} />
          <td className="border-r p-2 text-right font-semibold tabular-nums text-primary">
            {display(row.final_stock)}{entry && <p className="text-[10px] font-normal text-muted-foreground">Recalculate on save</p>}
          </td>
          <td className="border-r p-2 text-right text-xs tabular-nums">{row.daily_costs.map((cost) => <p key={cost.currency}>{cost.known_cost} {cost.currency}</p>)}{!row.daily_costs.length && <span>—</span>}{row.unpriced_used_rows > 0 && <p className="text-muted-foreground">Incomplete</p>}</td>
          {editing && <>
            <td className="p-2">{entry && <Button variant="ghost" size="sm" disabled={pending} onClick={() => onRemove(id)}>Clear</Button>}</td>
          </>}
        </tr>;
      })}</tbody>
    </table>
  </div>;
}
