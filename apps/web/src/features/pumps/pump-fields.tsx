import { Trash2 } from "lucide-react";
import { pumpOperatingStates, pumpTypes } from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PumpDraft } from "./pump-form";

export function PumpField({ label, value, onChange, numeric = false, disabled = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="block min-w-0 space-y-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <Input value={value} inputMode={numeric ? "decimal" : "text"} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function PumpFields({ pump, position, canRemove, onChange, onRemove }: {
  pump: PumpDraft;
  position: number;
  canRemove: boolean;
  onChange: (pump: PumpDraft) => void;
  onRemove: () => void;
}) {
  function patch(changes: Partial<PumpDraft>) {
    onChange({ ...pump, ...changes });
  }
  return (
    <section className="space-y-3 rounded-md border p-3" aria-label={`Pump ${position}`}>
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Pump {position}</h4>
        <Button size="icon" variant="ghost" disabled={!canRemove} aria-label={`Remove pump ${position}`} onClick={onRemove}><Trash2 /></Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <PumpField label="Pump name *" value={pump.name} onChange={(name) => patch({ name })} />
        <PumpField label="Model *" value={pump.model} onChange={(model) => patch({ model })} />
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Pump type</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={pump.pump_type}
            onChange={(event) => {
              const type = pumpTypes.find((item) => item === event.target.value);
              if (type) patch({ pump_type: type, rod_diameter_inch: type === "triplex" ? "" : pump.rod_diameter_inch });
            }}>
            <option value="triplex">Triplex (single-acting)</option>
            <option value="duplex">Duplex (double-acting)</option>
          </select>
        </label>
        <PumpField label="Stroke length (in) *" value={pump.stroke_length_inch} numeric onChange={(stroke_length_inch) => patch({ stroke_length_inch })} />
        <PumpField label="Liner diameter (in) *" value={pump.liner_diameter_inch} numeric onChange={(liner_diameter_inch) => patch({ liner_diameter_inch })} />
        {pump.pump_type === "duplex" && <PumpField label="Rod diameter (in)" value={pump.rod_diameter_inch} numeric onChange={(rod_diameter_inch) => patch({ rod_diameter_inch })} />}
        <PumpField label="Volumetric efficiency (%) *" value={pump.efficiency_pct} numeric onChange={(efficiency_pct) => patch({ efficiency_pct })} />
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Operating state</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm capitalize" value={pump.operating_state}
            onChange={(event) => {
              const state = pumpOperatingStates.find((item) => item === event.target.value);
              if (state) patch({ operating_state: state, strokes_per_minute: state === "stopped" ? "0" : state === "unknown" ? "" : pump.operating_state === "running" ? pump.strokes_per_minute : "" });
            }}>
            {pumpOperatingStates.map((state) => <option key={state} value={state}>{state}</option>)}
          </select>
        </label>
        <PumpField label="Speed (SPM)" value={pump.strokes_per_minute} numeric disabled={pump.operating_state !== "running"} onChange={(strokes_per_minute) => patch({ strokes_per_minute })} />
      </div>
      <PumpField label="Measured output (US gal/stroke)" value={pump.measured_output_gal_per_stroke} numeric onChange={(measured_output_gal_per_stroke) => patch({ measured_output_gal_per_stroke })} />
      <p className="text-xs text-muted-foreground">Optional measured output overrides the efficiency-adjusted estimate. Efficiency is not applied twice. Duplex estimates assume a double-acting design and require rod diameter.</p>
    </section>
  );
}
