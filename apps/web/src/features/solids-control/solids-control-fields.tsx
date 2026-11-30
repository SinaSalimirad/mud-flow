import { Trash2 } from "lucide-react";
import { screenDesignationBases, solidsControlTypes } from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EquipmentDraft } from "./solids-control-form";

export function EquipmentField({ label, value, onChange, numeric = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
}) {
  return (
    <label className="block min-w-0 space-y-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <Input value={value} inputMode={numeric ? "decimal" : "text"} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function EquipmentFields({ item, position, canRemove, onChange, onRemove }: {
  item: EquipmentDraft;
  position: number;
  canRemove: boolean;
  onChange: (item: EquipmentDraft) => void;
  onRemove: () => void;
}) {
  function patch(changes: Partial<EquipmentDraft>) {
    onChange({ ...item, ...changes });
  }
  return (
    <section className="space-y-3 rounded-md border p-3" aria-label={`Equipment ${position}`}>
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Equipment {position}</h4>
        <Button size="icon" variant="ghost" disabled={!canRemove} aria-label={`Remove equipment ${position}`} onClick={onRemove}><Trash2 /></Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <EquipmentField label="Equipment ID / name *" value={item.name} onChange={(name) => patch({ name })} />
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Type</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2 capitalize" value={item.equipment_type} onChange={(event) => {
            const type = solidsControlTypes.find((option) => option === event.target.value);
            if (type) patch({ equipment_type: type });
          }}>
            {solidsControlTypes.map((type) => <option key={type} value={type}>{type.replaceAll("-", " ")}</option>)}
          </select>
        </label>
        <EquipmentField label="Manufacturer" value={item.manufacturer} onChange={(manufacturer) => patch({ manufacturer })} />
        <EquipmentField label="Model" value={item.model} onChange={(model) => patch({ model })} />
        <EquipmentField label="Screen designation" value={item.screen_designation} onChange={(screen_designation) => patch({ screen_designation, screen_basis: screen_designation.trim() ? item.screen_basis : "unknown" })} />
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Screen designation basis</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={item.screen_basis} disabled={!item.screen_designation.trim()} onChange={(event) => {
            const basis = screenDesignationBases.find((option) => option === event.target.value);
            if (basis) patch({ screen_basis: basis });
          }}>
            <option value="unknown">Not established</option><option value="api">API designation</option><option value="mesh">Mesh designation</option>
          </select>
        </label>
        <EquipmentField label="Usage" value={item.usage} onChange={(usage) => patch({ usage })} />
        <EquipmentField label="Hours used (0–24 h)" value={item.hours_used} numeric onChange={(hours_used) => patch({ hours_used })} />
        <EquipmentField label="Previous cumulative hours" value={item.previous_cumulative_hours} numeric onChange={(previous_cumulative_hours) => patch({ previous_cumulative_hours })} />
      </div>
      <p className="text-xs text-muted-foreground">Preserve screen designations as recorded (e.g. 170/170/170/170). Do not infer mesh or API size. Blank hours mean unknown, not zero. Enter the prior cumulative baseline for this reporting period; revisions do not advance time automatically.</p>
    </section>
  );
}
