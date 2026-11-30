import { Trash2 } from "lucide-react";
import { mudFluidTypes } from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sampleFieldGroups } from "./mud-property-fields.data";
import type { SampleDraft } from "./mud-property-form";

export function SampleField({ label, value, onChange, numeric = false, type = "text" }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
  type?: "text" | "date";
}) {
  return (
    <label className="block min-w-0 space-y-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <Input type={type} value={value} inputMode={numeric ? "decimal" : "text"} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function SampleFields({ item, position, canRemove, onChange, onRemove }: {
  item: SampleDraft;
  position: number;
  canRemove: boolean;
  onChange: (item: SampleDraft) => void;
  onRemove: () => void;
}) {
  function patch(changes: Partial<SampleDraft>) { onChange({ ...item, ...changes }); }
  return (
    <section className="space-y-3 rounded-md border p-3" aria-label={`Sample ${position}`}>
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Sample {position}{item.name ? ` · ${item.name}` : ""}</h4>
        <Button size="icon" variant="ghost" disabled={!canRemove} aria-label={`Remove sample ${position}`} onClick={onRemove}><Trash2 /></Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SampleField label="Sample label *" value={item.name} onChange={(name) => patch({ name })} />
        <SampleField label="Sample date *" type="date" value={item.sample_date} onChange={(sample_date) => patch({ sample_date })} />
        <SampleField label="Local sample time (HH:mm)" value={item.sample_time} onChange={(sample_time) => patch({ sample_time })} />
        <SampleField label="Sample from" value={item.sample_from} onChange={(sample_from) => patch({ sample_from })} />
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Fluid type</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2 uppercase" value={item.fluid_type} onChange={(event) => {
            const type = mudFluidTypes.find((option) => option === event.target.value);
            if (type) patch({ fluid_type: type });
          }}>{mudFluidTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select>
        </label>
        <SampleField label="Fluid / system name" value={item.fluid_name} onChange={(fluid_name) => patch({ fluid_name })} />
        <SampleField label="Flowline temperature note" value={item.flowline_temp_note} onChange={(flowline_temp_note) => patch({ flowline_temp_note })} />
      </div>
      <p className="text-xs text-muted-foreground">24:00 means the end of the recorded date. Blank numeric values are unknown, not zero. Units are explicit; HTHP volume is the reported result, not a raw filtrate reading requiring a correction.</p>
      {sampleFieldGroups.map((group) => (
        <details key={group.title} className="rounded-md border p-3">
          <summary className="cursor-pointer text-sm font-medium">{group.title}</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {group.fields.map(([field, label]) => <SampleField key={field} label={label} numeric value={item[field]} onChange={(value) => patch({ [field]: value })} />)}
          </div>
        </details>
      ))}
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Remarks</span>
        <textarea rows={2} maxLength={4000} className="w-full rounded-md border border-input bg-background p-2" value={item.remarks} onChange={(event) => patch({ remarks: event.target.value })} />
      </label>
    </section>
  );
}
