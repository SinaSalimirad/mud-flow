import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DraftField } from "./drill-string-component-editor";
import { blankBit, type ConfigurationDraft, nextDraftKey } from "./drill-string-form";

export function BitEditor({ bit, onChange }: {
  bit: ConfigurationDraft["bit"];
  onChange: (bit: ConfigurationDraft["bit"]) => void;
}) {
  if (!bit) return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">No bit information recorded.</p>
      <Button variant="outline" onClick={() => onChange(blankBit())}><Plus /> Add bit details</Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <DraftField label="Bit type" value={bit.bit_type} onChange={(bit_type) => onChange({ ...bit, bit_type })} />
        <DraftField label="Bit size (in)" value={bit.bit_size_inch} decimal onChange={(bit_size_inch) => onChange({ ...bit, bit_size_inch })} />
        <DraftField label="Manufacturer" value={bit.manufacturer} onChange={(manufacturer) => onChange({ ...bit, manufacturer })} />
        <DraftField label="Known TFA (in²)" value={bit.known_tfa_in2} decimal onChange={(known_tfa_in2) => onChange({ ...bit, known_tfa_in2 })} />
      </div>
      <p className="text-xs text-muted-foreground">Known TFA takes precedence over the nozzle-derived area. Both values remain visible.</p>
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-medium">Nozzle groups</h4>
        <Button variant="outline" size="sm" disabled={bit.nozzles.length >= 256} onClick={() => onChange({ ...bit, nozzles: [...bit.nozzles, { key: nextDraftKey(), size_32nd_inch: "", quantity: "" }] })}><Plus /> Add</Button>
      </div>
      {bit.nozzles.map((nozzle, index) => (
        <div key={nozzle.key} className="flex items-end gap-2">
          <div className="min-w-0 flex-1"><DraftField label="Size (1/32 in)" value={nozzle.size_32nd_inch} decimal onChange={(size_32nd_inch) => onChange({ ...bit, nozzles: bit.nozzles.map((row, i) => i === index ? { ...row, size_32nd_inch } : row) })} /></div>
          <div className="min-w-0 flex-1"><DraftField label="Quantity" value={nozzle.quantity} decimal onChange={(quantity) => onChange({ ...bit, nozzles: bit.nozzles.map((row, i) => i === index ? { ...row, quantity } : row) })} /></div>
          <Button variant="ghost" size="icon" aria-label={`Remove nozzle group ${index + 1}`} onClick={() => onChange({ ...bit, nozzles: bit.nozzles.filter((_, i) => i !== index) })}><Trash2 /></Button>
        </div>
      ))}
      <Button variant="outline" onClick={() => onChange(null)}>Remove bit details</Button>
    </div>
  );
}
