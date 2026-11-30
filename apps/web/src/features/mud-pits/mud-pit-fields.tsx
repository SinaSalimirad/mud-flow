import { Trash2 } from "lucide-react";
import { mudPitRoles } from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PitDraft } from "./mud-pit-form";

export function PitField({ label, value, onChange, numeric = false }: {
  label: string; value: string; onChange: (value: string) => void; numeric?: boolean;
}) {
  return <label className="block min-w-0 space-y-1.5 text-sm">
    <span className="font-medium">{label}</span>
    <Input value={value} inputMode={numeric ? "decimal" : "text"} onChange={(event) => onChange(event.target.value)} />
  </label>;
}
export function PitFields({ item, position, canRemove, onChange, onRemove }: {
  item: PitDraft; position: number; canRemove: boolean; onChange: (item: PitDraft) => void; onRemove: () => void;
}) {
  function patch(changes: Partial<PitDraft>) { onChange({ ...item, ...changes }); }
  return <section className="space-y-3 rounded-md border p-3" aria-label={`Pit ${position}`}>
    <div className="flex items-center justify-between"><h4 className="text-sm font-semibold">Pit {position}</h4>
      <Button size="icon" variant="ghost" disabled={!canRemove} aria-label={`Remove pit ${position}`} onClick={onRemove}><Trash2 /></Button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <PitField label="Pit name *" value={item.name} onChange={(name) => patch({ name })} />
      <label className="block space-y-1.5 text-sm"><span className="font-medium">Current role</span>
        <select className="h-9 w-full rounded-md border border-input bg-background px-2 capitalize" value={item.pit_role} onChange={(event) => {
          const role = mudPitRoles.find((option) => option === event.target.value);
          if (role) patch({ pit_role: role });
        }}>{mudPitRoles.map((role) => <option key={role} value={role}>{role.replaceAll("-", " ")}</option>)}</select>
      </label>
      <PitField label="Nominal capacity (bbl) *" value={item.capacity_bbl} numeric onChange={(capacity_bbl) => patch({ capacity_bbl })} />
      <PitField label="Measured volume (bbl)" value={item.volume_bbl} numeric onChange={(volume_bbl) => patch({ volume_bbl })} />
      <PitField label="Mud weight (pcf)" value={item.density_pcf} numeric onChange={(density_pcf) => patch({ density_pcf })} />
      <PitField label="Mud / fluid type" value={item.mud_type} onChange={(mud_type) => patch({ mud_type })} />
    </div>
    <p className="text-xs text-muted-foreground">Blank volume means unknown; enter 0 for a confirmed empty pit. Nominal capacity is not a safe operating fill limit.</p>
  </section>;
}
