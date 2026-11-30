import { useQuery } from "@tanstack/react-query";
import { Database } from "lucide-react";
import type { SolidsControlConfiguration } from "validation";
import { Card } from "@/components/ui/card";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { solidsControlApi } from "./solids-control.api";

function format(value: number | null | undefined) {
  return value == null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function Metric({ label, value }: { label: string; value: number | null | undefined }) {
  return <Card className="space-y-1 p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-semibold tabular-nums">{format(value)}</p></Card>;
}

export function SolidsControlResults({ snapshot }: { snapshot: SolidsControlConfiguration }) {
  const result = useQuery(solidsControlApi.calculation(snapshot.well_id, snapshot.id));
  const calculation = result.error ? undefined : result.data;
  return (
    <section className="space-y-4" aria-label="Solids control results">
      {result.isPending && <WellSkeleton />}
      {result.error && <WellQueryError error={result.error} retry={() => { void result.refetch(); }} />}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <Metric label="Equipment count" value={snapshot.equipment.length} />
        <Metric label="Total equipment-hours (h)" value={calculation?.total_equipment_hours_used} />
        <Metric label="Known equipment-hours (h)" value={calculation?.known_hours_used} />
      </div>
      {calculation && calculation.unresolved_positions.length > 0 && <Card className="space-y-1 p-4"><p className="font-medium">Incomplete usage record</p><p className="text-sm text-muted-foreground">Unknown hours at positions {calculation.unresolved_positions.join(", ")}. Total is not known.</p></Card>}
      <Card className="overflow-hidden">
        <div className="border-b p-4"><h2 className="font-semibold">Solids control equipment</h2><p className="text-xs text-muted-foreground">Daily usage and recorded screen designations</p></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground"><tr>{["Equipment", "Type", "Manufacturer", "Model", "Screen designation", "Usage", "Hours used", "Cumulative hours"].map((heading) => <th key={heading} scope="col" className="p-3 font-medium">{heading}</th>)}</tr></thead>
            <tbody>{snapshot.equipment.map((item, index) => <tr key={item.name} className="border-b last:border-0">
              <td className="p-3 font-medium">{item.name}</td><td className="p-3 capitalize">{item.equipment_type.replaceAll("-", " ")}</td>
              <td className="p-3">{item.manufacturer ?? "—"}</td><td className="p-3">{item.model ?? "—"}</td>
              <td className="p-3">{item.screen_designation ?? "—"}<p className="text-xs text-muted-foreground">{item.screen_basis === "unknown" ? "Basis not established" : item.screen_basis.toUpperCase()}</p></td>
              <td className="p-3">{item.usage ?? "—"}</td><td className="p-3 tabular-nums">{format(item.hours_used)}</td><td className="p-3 tabular-nums">{format(calculation?.equipment[index]?.cumulative_hours)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {snapshot.equipment.map((item, index) => <Card key={item.name} className="space-y-3 p-4">
          <Database className="size-5 text-primary" aria-hidden="true" />
          <div><h3 className="break-words font-semibold">{item.name}</h3><p className="text-xs capitalize text-muted-foreground">{item.equipment_type.replaceAll("-", " ")} · {item.manufacturer ?? "Unknown manufacturer"}</p></div>
          <dl className="space-y-2 border-t pt-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Screen designation</dt><dd className="break-words">{item.screen_designation ?? "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Hours used</dt><dd className="tabular-nums">{format(item.hours_used)} h</dd></div>
            <div><dt className="text-xs text-muted-foreground">Previous / cumulative hours</dt><dd className="tabular-nums">{format(item.previous_cumulative_hours)} / {format(calculation?.equipment[index]?.cumulative_hours)} h</dd></div>
          </dl>
        </Card>)}
      </div>
      <p className="text-xs text-muted-foreground">Equipment-hours sum across devices and may exceed 24 h. Cumulative hours require both inputs. No solids removal or screen separation efficiency is inferred.</p>
    </section>
  );
}
