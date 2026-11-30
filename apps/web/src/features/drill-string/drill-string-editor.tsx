import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { DrillString, DrillStringCreate } from "validation";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { BitEditor } from "./drill-string-bit-editor";
import { ComponentEditor, DraftField } from "./drill-string-component-editor";
import { blankComponent, type ConfigurationDraft, initialDraft, parseDraft } from "./drill-string-form";
import { drillStringApi, drillStringKeys } from "./drill-string.api";

function moveComponent(draft: ConfigurationDraft, index: number, offset: number) {
  const target = index + offset;
  const components = [...draft.components];
  const current = components[index];
  const other = components[target];
  if (!current || !other || current.length_mode === "remainder" || other.length_mode === "remainder") return draft;
  components[index] = other;
  components[target] = current;
  return { ...draft, components };
}

export function DrillStringEditor({ wellId, snapshot, onClose, onSaved, writable }: {
  wellId: string;
  snapshot?: DrillString;
  onClose: () => void;
  onSaved: (record: DrillString) => void;
  writable: boolean;
}) {
  const client = useQueryClient();
  const [initial] = useState(() => initialDraft(snapshot));
  const [issues, setIssues] = useState<z.ZodIssue[]>([]);
  const mutation = useMutation({
    mutationFn: (input: DrillStringCreate) => snapshot
      ? drillStringApi.revise(wellId, snapshot.id, input)
      : drillStringApi.create(wellId, input),
    onSuccess: async (saved) => {
      client.setQueryData(drillStringKeys.detail(wellId, saved.id), saved);
      await client.invalidateQueries({ queryKey: drillStringKeys.all(wellId) });
      toast.success(snapshot ? "Revision created." : "Configuration created.");
      onSaved(saved);
    },
    onError: () => { void client.invalidateQueries({ queryKey: drillStringKeys.all(wellId) }); },
  });

  const form = useForm({
    defaultValues: { draft: initial },
    onSubmit: ({ value }) => {
      if (!writable || mutation.isPending) return;
      const parsed = parseDraft(value.draft);
      if (!parsed.success) {
        setIssues(parsed.error.issues);
        return;
      }
      setIssues([]);
      mutation.mutate(parsed.data);
    },
  });

  return (
    <Sheet title={snapshot ? `New revision of ${snapshot.name}` : "New drill string"} description="Components are ordered from surface to bottom. Saving creates an immutable snapshot." pending={mutation.isPending} onClose={onClose}>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => { event.preventDefault(); void form.handleSubmit(); }}>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <form.Field name="draft">
            {(field) => {
              const draft = field.state.value;
              function change(next: ConfigurationDraft) {
                field.handleChange(next);
                setIssues([]);
                mutation.reset();
              }
              return (
                <fieldset disabled={mutation.isPending || !writable} className="space-y-5">
                  <DraftField label="Configuration name *" value={draft.name} onChange={(name) => change({ ...draft, name })} />
                  <label className="block space-y-1 text-sm"><span className="font-medium">Description</span><textarea rows={3} className="w-full rounded-md border border-input bg-background p-2" value={draft.description} onChange={(event) => change({ ...draft, description: event.target.value })} /></label>
                  <DraftField label="Reference length (m)" value={draft.reference_length_m} decimal onChange={(reference_length_m) => change({ ...draft, reference_length_m })} />
                  <p className="text-xs text-muted-foreground">Required only when the first component uses remainder length.</p>
                  <div className="flex items-center justify-between gap-2 border-t pt-4"><h3 className="font-semibold">Ordered components</h3><Button variant="outline" size="sm" disabled={draft.components.length >= 200} onClick={() => change({ ...draft, components: [...draft.components, blankComponent()] })}><Plus /> Add tool</Button></div>
                  {draft.components.map((component, index) => (
                    <ComponentEditor key={component.key} component={component} index={index} count={draft.components.length}
                      canMoveUp={index > 0 && component.length_mode !== "remainder" && draft.components[index - 1]?.length_mode !== "remainder"}
                      canMoveDown={index < draft.components.length - 1 && component.length_mode !== "remainder" && draft.components[index + 1]?.length_mode !== "remainder"}
                      onChange={(value) => change({ ...draft, components: draft.components.map((row, i) => i === index ? value : row) })}
                      move={(offset) => change(moveComponent(draft, index, offset))}
                      remove={() => change({ ...draft, components: draft.components.filter((_, i) => i !== index) })} />
                  ))}
                  <h3 className="border-t pt-4 font-semibold">Bit & nozzles</h3>
                  <BitEditor bit={draft.bit} onChange={(bit) => change({ ...draft, bit })} />
                  <DraftField label="Recorded downhole pressure loss (psi)" value={draft.downhole_pressure_loss_psi} decimal onChange={(downhole_pressure_loss_psi) => change({ ...draft, downhole_pressure_loss_psi })} />
                </fieldset>
              );
            }}
          </form.Field>
          {!writable && <p role="alert" className="mt-4 text-sm text-destructive">The parent is no longer available. Saving is disabled.</p>}
          {issues.length > 0 && <div role="alert" className="mt-4 space-y-1 rounded-md border border-destructive/50 p-3 text-sm text-destructive">
            <p className="font-medium">Correct the following inputs:</p>
            {issues.map((issue, index) => <p key={`${issue.path.join(".")}:${index}`}>{issue.path.join(".") || "Configuration"}: {issue.message}</p>)}
          </div>}
          {mutation.error && <p role="alert" className="mt-4 rounded-md border border-destructive/50 p-3 text-sm text-destructive">{mutation.error.message}</p>}
        </div>
        <footer className="flex justify-end gap-2 border-t p-4">
          <Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!writable || mutation.isPending}>{mutation.isPending ? "Saving…" : snapshot ? "Create revision" : "Create configuration"}</Button>
        </footer>
      </form>
    </Sheet>
  );
}
