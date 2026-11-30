import { useQuery } from "@tanstack/react-query";
import type { MudPitCalculation, MudPitConfiguration, MudPitItem } from "validation";
import { Card } from "@/components/ui/card";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { mudPitApi } from "./mud-pit.api";

function format(value: number | null | undefined, digits = 3) {
  return value == null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: digits });
}
function Metric({ label, value, unit = "bbl" }: { label: string; value: number | null | undefined; unit?: string }) {
  return <Card className="min-w-0 space-y-1 p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="break-words text-xl font-semibold tabular-nums">{format(value)} <span className="text-xs font-normal text-muted-foreground">{unit}</span></p></Card>;
}
function PitCard({ item, result }: { item: MudPitItem; result?: MudPitCalculation["pits"][number] }) {
  const fill = result?.fill_pct;
  return <Card className="space-y-3 p-4">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0"><h3 className="break-words font-semibold">{item.name}</h3><p className="break-words text-xs text-muted-foreground">{item.mud_type ?? "Unknown fluid"}</p></div>
      <span className="shrink-0 rounded-md border bg-muted px-2 py-1 text-xs capitalize">{item.pit_role.replaceAll("-", " ")}</span>
    </div>
    <div className="flex items-center gap-4">
      <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-md border-2 border-border bg-muted/50" role="img" aria-label={fill == null ? "Fill unknown" : `${format(fill, 1)} percent filled`}>
        {fill == null ? <span className="absolute inset-0 grid place-items-center text-lg text-muted-foreground">?</span> : <div className="absolute inset-x-0 bottom-0 bg-primary/60" style={{ height: `${fill}%` }} />}
      </div>
      <div className="min-w-0 space-y-1"><p className="text-xl font-semibold tabular-nums">{format(item.volume_bbl)} <span className="text-xs font-normal text-muted-foreground">bbl</span></p>
        <p className="text-xs text-muted-foreground">Capacity {format(item.capacity_bbl)} bbl</p><p className="text-sm tabular-nums">{fill == null ? "Fill unknown" : `${format(fill, 1)}% filled`}</p>
      </div>
    </div>
    <dl className="grid grid-cols-2 gap-2 border-t pt-3 text-sm">
      <div><dt className="text-xs text-muted-foreground">Nominal free capacity</dt><dd>{format(result?.free_capacity_bbl)} bbl</dd></div>
      <div><dt className="text-xs text-muted-foreground">Mass</dt><dd>{format(result?.mass_mt)} MT</dd></div>
      <div><dt className="text-xs text-muted-foreground">Mud weight</dt><dd>{format(item.density_pcf)} pcf</dd></div>
    </dl>
  </Card>;
}
function PitTable({ snapshot, calculation }: { snapshot: MudPitConfiguration; calculation?: MudPitCalculation }) {
  return <Card className="overflow-hidden">
    <div className="border-b p-4"><h2 className="font-semibold">Surface pit inventory</h2><p className="text-xs text-muted-foreground">Volumes in bbl · mass in metric tonnes · density in pcf</p></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm">
      <thead className="bg-muted/50 text-xs text-muted-foreground"><tr>{["Pit", "Role", "Fluid", "Capacity", "Volume", "Density", "Fill %", "Free capacity", "Mass"].map((heading) => <th key={heading} scope="col" className="p-3 font-medium">{heading}</th>)}</tr></thead>
      <tbody>{snapshot.pits.map((item, index) => {
        const row = calculation?.pits[index];
        return <tr key={item.name} className="border-b last:border-0">
          <td className="p-3 font-medium">{item.name}</td><td className="p-3 capitalize">{item.pit_role.replaceAll("-", " ")}</td><td className="p-3">{item.mud_type ?? "—"}</td>
          <td className="p-3 tabular-nums">{format(item.capacity_bbl)}</td><td className="p-3 tabular-nums">{format(item.volume_bbl)}</td><td className="p-3 tabular-nums">{format(item.density_pcf)}</td>
          <td className="p-3 tabular-nums">{format(row?.fill_pct, 1)}</td><td className="p-3 tabular-nums">{format(row?.free_capacity_bbl)}</td><td className="p-3 tabular-nums">{format(row?.mass_mt)}</td>
        </tr>;
      })}</tbody>
    </table></div>
  </Card>;
}
export function MudPitResults({ snapshot }: { snapshot: MudPitConfiguration }) {
  const result = useQuery(mudPitApi.calculation(snapshot.well_id, snapshot.id));
  const calculation = result.error ? undefined : result.data;
  return <section className="space-y-4" aria-label="Surface volume results">
    {result.isPending && <WellSkeleton />}
    {result.error && <WellQueryError error={result.error} retry={() => { void result.refetch(); }} />}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
      <Metric label="Nominal capacity" value={calculation?.total_capacity_bbl} />
      <Metric label="Surface volume (all fluids)" value={calculation?.surface_volume_bbl} />
      <Metric label="Active volume" value={calculation?.active_volume_bbl} />
      <Metric label="Reserve volume" value={calculation?.reserve_volume_bbl} />
      <Metric label="Not mud" value={calculation?.not_mud_volume_bbl} />
      <Metric label="Unknown role" value={calculation?.unknown_role_volume_bbl} />
      <Metric label="Nominal free capacity" value={calculation?.free_capacity_bbl} />
      <Metric label="Total fluid mass" value={calculation?.total_mass_mt} unit="MT" />
    </div>
    {calculation && calculation.unresolved_volume_positions.length > 0 && <Card className="space-y-1 p-4"><p className="font-medium">Incomplete surface record</p><p className="text-sm text-muted-foreground">Unknown volumes at pit positions {calculation.unresolved_volume_positions.join(", ")}. Known subtotal: {format(calculation.known_surface_volume_bbl)} bbl. Complete totals are not assumed.</p></Card>}
    <PitTable snapshot={snapshot} calculation={calculation} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{snapshot.pits.map((item, index) => <PitCard key={item.name} item={item} result={calculation?.pits[index]} />)}</div>
    <p className="text-xs text-muted-foreground">Nominal fill and free capacity do not certify safe operating limits. Surface volume excludes downhole volume. Mass is unknown if any nonempty pit has unknown density.</p>
  </section>;
}
