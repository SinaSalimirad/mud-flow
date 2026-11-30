import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import {
  drillStringGeometryModes,
  drillStringLengthModes,
  drillStringToolTypes,
} from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ComponentDraft } from "./drill-string-form";

export function DraftField({ label, value, onChange, decimal = false, disabled = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  decimal?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="block min-w-0 space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <Input value={value} inputMode={decimal ? "decimal" : "text"} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function DraftSelect<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="block min-w-0 space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <select value={value} className="h-9 w-full rounded-md border border-input bg-background px-2 capitalize disabled:opacity-50"
        onChange={(event) => {
          const selected = options.find((option) => option === event.target.value);
          if (selected !== undefined) onChange(selected);
        }}>
        {options.map((option) => <option key={option} value={option}>{option.replaceAll("-", " ")}</option>)}
      </select>
    </label>
  );
}

export function ComponentEditor({ component, index, count, onChange, move, remove }: {
  component: ComponentDraft;
  index: number;
  count: number;
  onChange: (component: ComponentDraft) => void;
  move: (offset: number) => void;
  remove: () => void;
}) {
  function patch(values: Partial<ComponentDraft>) {
    onChange({ ...component, ...values });
  }
  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-medium">Component {index + 1}</h4>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" aria-label={`Move component ${index + 1} up`} disabled={index === 0 || component.length_mode === "remainder"} onClick={() => move(-1)}><ArrowUp /></Button>
          <Button variant="ghost" size="icon" aria-label={`Move component ${index + 1} down`} disabled={index === count - 1 || component.length_mode === "remainder"} onClick={() => move(1)}><ArrowDown /></Button>
          <Button variant="ghost" size="icon" aria-label={`Remove component ${index + 1}`} disabled={count <= 1} onClick={remove}><Trash2 /></Button>
        </div>
      </div>
      <DraftField label="Tool name *" value={component.name} onChange={(name) => patch({ name })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <DraftSelect label="Tool type" value={component.tool_type} options={drillStringToolTypes} onChange={(tool_type) => patch({ tool_type })} />
        <DraftSelect label="Length mode" value={component.length_mode} options={index === 0 ? drillStringLengthModes : ["fixed"]} onChange={(length_mode) => patch({ length_mode, length_m: length_mode === "remainder" ? "" : component.length_m })} />
        <DraftField label={component.length_mode === "remainder" ? "Length (computed)" : "Length (m) *"} value={component.length_m} decimal disabled={component.length_mode === "remainder"} onChange={(length_m) => patch({ length_m })} />
        <DraftSelect label="Geometry model" value={component.geometry_mode} options={drillStringGeometryModes} onChange={(geometry_mode) => patch({ geometry_mode })} />
        <DraftField label="OD (in)" value={component.outer_diameter_inch} decimal onChange={(outer_diameter_inch) => patch({ outer_diameter_inch })} />
        <DraftField label="ID (in)" value={component.inner_diameter_inch} decimal onChange={(inner_diameter_inch) => patch({ inner_diameter_inch })} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={component.is_bha} onChange={(event) => patch({ is_bha: event.target.checked })} className="accent-primary" /> Part of BHA
      </label>
      {component.geometry_mode === "unmodeled" && <p className="text-xs text-muted-foreground">Volumes are unknown for this tool. Choose uniform tubular only if that physical approximation is appropriate.</p>}
    </div>
  );
}
