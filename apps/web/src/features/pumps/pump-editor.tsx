import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { PumpConfiguration, PumpConfigurationCreate } from "validation";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { PumpField, PumpFields } from "./pump-fields";
import { blankPump, initialPumpDraft, parsePumpDraft, type PumpConfigurationDraft } from "./pump-form";
import { pumpApi, pumpKeys } from "./pump.api";

export function PumpEditor({ wellId, snapshot, writable, onClose, onSaved }: {
  wellId: string;
  snapshot?: PumpConfiguration;
  writable: boolean;
  onClose: () => void;
  onSaved: (record: PumpConfiguration) => void;
}) {
  const client = useQueryClient();
  const [initial] = useState(() => initialPumpDraft(snapshot));
  const [issues, setIssues] = useState<z.ZodIssue[]>([]);
  const mutation = useMutation({
    mutationFn: (input: PumpConfigurationCreate) => snapshot
      ? pumpApi.revise(wellId, snapshot.id, input)
      : pumpApi.create(wellId, input),
    onSuccess: async (saved) => {
      client.setQueryData(pumpKeys.detail(wellId, saved.id), saved);
      await client.invalidateQueries({ queryKey: pumpKeys.all(wellId) });
      toast.success(snapshot ? "Pump revision created." : "Pump configuration created.");
      onSaved(saved);
    },
    onError: () => { void client.invalidateQueries({ queryKey: pumpKeys.all(wellId) }); },
  });
  const form = useForm({
    defaultValues: { draft: initial },
    onSubmit: ({ value }) => {
      if (!writable || mutation.isPending) return;
      const parsed = parsePumpDraft(value.draft);
      if (!parsed.success) { setIssues(parsed.error.issues); return; }
      setIssues([]);
      mutation.mutate(parsed.data);
    },
  });

  return (
    <Sheet title={snapshot ? "New pump revision" : "New pump configuration"} description="Record equipment and operating conditions. Saving creates an immutable snapshot." pending={mutation.isPending} onClose={onClose}>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => { event.preventDefault(); void form.handleSubmit(); }}>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <form.Field name="draft">
            {(field) => {
              const draft = field.state.value;
              function change(next: PumpConfigurationDraft) {
                field.handleChange(next);
                setIssues([]);
                mutation.reset();
              }
              return (
                <fieldset disabled={mutation.isPending || !writable} className="space-y-4">
                  <PumpField label="Configuration name *" value={draft.name} onChange={(name) => change({ ...draft, name })} />
                  <label className="block space-y-1.5 text-sm"><span className="font-medium">Description</span><textarea className="w-full rounded-md border border-input bg-background p-2" rows={3} maxLength={4000} value={draft.description} onChange={(event) => change({ ...draft, description: event.target.value })} /></label>
                  <PumpField label="Recorded standpipe pressure (psi)" value={draft.standpipe_pressure_psi} numeric onChange={(standpipe_pressure_psi) => change({ ...draft, standpipe_pressure_psi })} />
                  <div className="flex items-center justify-between border-t pt-4">
                    <h3 className="font-semibold">Pump equipment</h3>
                    <Button size="sm" variant="outline" disabled={draft.pumps.length >= 50} onClick={() => change({ ...draft, pumps: [...draft.pumps, blankPump()] })}><Plus /> Add pump</Button>
                  </div>
                  {draft.pumps.map((pump, index) => (
                    <PumpFields key={pump.key} pump={pump} position={index + 1} canRemove={draft.pumps.length > 1}
                      onChange={(value) => change({ ...draft, pumps: draft.pumps.map((row, i) => i === index ? value : row) })}
                      onRemove={() => change({ ...draft, pumps: draft.pumps.filter((_, i) => i !== index) })} />
                  ))}
                </fieldset>
              );
            }}
          </form.Field>
          {!writable && <p role="alert" className="text-sm text-destructive">Parent availability changed. Saving is disabled.</p>}
          {!!issues.length && <div role="alert" className="space-y-1 rounded-md border border-destructive/50 p-3 text-sm text-destructive">
            {issues.map((issue, index) => <p key={`${issue.path.join(".")}:${index}`}>{issue.path.join(".") || "Configuration"}: {issue.message}</p>)}
          </div>}
          {mutation.error && <p role="alert" className="rounded-md border border-destructive/50 p-3 text-sm text-destructive">{mutation.error.message}</p>}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t p-4">
          <Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!writable || mutation.isPending}>{mutation.isPending ? "Saving…" : snapshot ? "Create revision" : "Create configuration"}</Button>
        </footer>
      </form>
    </Sheet>
  );
}
