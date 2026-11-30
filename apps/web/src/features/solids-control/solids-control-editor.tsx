import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { SolidsControlConfiguration, SolidsControlConfigurationCreate } from "validation";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { EquipmentField, EquipmentFields } from "./solids-control-fields";
import { blankEquipment, initialEquipmentDraft, parseEquipmentDraft, type SolidsControlConfigurationDraft } from "./solids-control-form";
import { solidsControlApi, solidsControlKeys } from "./solids-control.api";

export function SolidsControlEditor({ wellId, snapshot, writable, onClose, onSaved }: {
  wellId: string;
  snapshot?: SolidsControlConfiguration;
  writable: boolean;
  onClose: () => void;
  onSaved: (record: SolidsControlConfiguration) => void;
}) {
  const client = useQueryClient();
  const [initial] = useState(() => initialEquipmentDraft(snapshot));
  const [issues, setIssues] = useState<z.ZodIssue[]>([]);
  const mutation = useMutation({
    mutationFn: (input: SolidsControlConfigurationCreate) => snapshot
      ? solidsControlApi.revise(wellId, snapshot.id, input)
      : solidsControlApi.create(wellId, input),
    onSuccess: async (saved) => {
      client.setQueryData(solidsControlKeys.detail(wellId, saved.id), saved);
      await client.invalidateQueries({ queryKey: solidsControlKeys.all(wellId) });
      toast.success(snapshot ? "Solids control revision created." : "Solids control configuration created.");
      onSaved(saved);
    },
    onError: () => { void client.invalidateQueries({ queryKey: solidsControlKeys.all(wellId) }); },
  });
  const form = useForm({
    defaultValues: { draft: initial },
    onSubmit: ({ value }) => {
      if (!writable || mutation.isPending) return;
      const parsed = parseEquipmentDraft(value.draft);
      if (!parsed.success) { setIssues(parsed.error.issues); return; }
      setIssues([]);
      mutation.mutate(parsed.data);
    },
  });

  return (
    <Sheet title={snapshot ? "New solids control revision" : "New solids control configuration"} description="Record equipment and daily usage. Saving creates an immutable snapshot." pending={mutation.isPending} onClose={onClose}>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => { event.preventDefault(); void form.handleSubmit(); }}>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <form.Field name="draft">
            {(field) => {
              const draft = field.state.value;
              function change(next: SolidsControlConfigurationDraft) {
                field.handleChange(next);
                setIssues([]);
                mutation.reset();
              }
              return (
                <fieldset disabled={mutation.isPending || !writable} className="space-y-4">
                  <EquipmentField label="Configuration name *" value={draft.name} onChange={(name) => change({ ...draft, name })} />
                  <label className="block space-y-1.5 text-sm"><span className="font-medium">Description</span><textarea className="w-full rounded-md border border-input bg-background p-2" rows={3} maxLength={4000} value={draft.description} onChange={(event) => change({ ...draft, description: event.target.value })} /></label>
                  <div className="flex items-center justify-between border-t pt-4">
                    <h3 className="font-semibold">Solids control equipment</h3>
                    <Button size="sm" variant="outline" disabled={draft.equipment.length >= 50} onClick={() => change({ ...draft, equipment: [...draft.equipment, blankEquipment()] })}><Plus /> Add equipment</Button>
                  </div>
                  {draft.equipment.map((item, index) => (
                    <EquipmentFields key={item.key} item={item} position={index + 1} canRemove={draft.equipment.length > 1}
                      onChange={(value) => change({ ...draft, equipment: draft.equipment.map((row, i) => i === index ? value : row) })}
                      onRemove={() => change({ ...draft, equipment: draft.equipment.filter((_, i) => i !== index) })} />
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
