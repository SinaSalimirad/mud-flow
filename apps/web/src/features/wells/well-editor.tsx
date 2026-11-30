import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  type WellCreate,
  type WellSelect,
  type WellUpdate,
  wellCreateSchema,
  wellDataSchema,
  wellUpdateSchema,
} from "validation";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { projectApi } from "@/features/projects/projects.api";
import { WellFormFields, type WellFormValues } from "./well-form-fields";
import { wellApi, wellKeys } from "./wells.api";

function initialValues(well?: WellSelect, projectId?: string): WellFormValues {
  return {
    project_id: well?.project_id ?? projectId ?? "",
    name: well?.name ?? "",
    designation: well?.designation ?? "",
    well_type: well?.well_type ?? "",
    status: well?.status ?? "pending",
    spud_date: well?.spud_date ?? "",
    rig_name: well?.rig_name ?? "",
    rig_type: well?.rig_type ?? "",
    water_depth: well?.water_depth == null ? "" : String(well.water_depth),
  };
}

function mutableValues(values: WellFormValues) {
  const depth = values.water_depth.trim();
  return {
    name: values.name,
    designation: values.designation,
    well_type: values.well_type,
    status: values.status,
    spud_date: values.spud_date,
    rig_name: values.rig_name,
    rig_type: values.rig_type,
    water_depth: depth === "" ? null : /^\d+(?:\.\d{1,5})?$/.test(depth) ? Number(depth) : Number.NaN,
  };
}

type SaveRequest = { mode: "create"; body: WellCreate } | { mode: "edit"; id: string; body: WellUpdate };

function buildRequest(values: WellFormValues, initial: WellFormValues, well?: WellSelect) {
  const data = mutableValues(values);
  if (!well) {
    const { status: _status, ...create } = data;
    const parsed = wellCreateSchema.safeParse({ ...create, project_id: values.project_id });
    if (!parsed.success) return { issues: parsed.error.issues };
    return { request: { mode: "create", body: parsed.data } satisfies SaveRequest };
  }

  const complete = wellDataSchema.safeParse(data);
  if (!complete.success) return { issues: complete.error.issues };
  const changes = Object.fromEntries(
    Object.entries(complete.data).filter(([key]) => {
      const field = key as keyof WellFormValues;
      return values[field] !== initial[field];
    }),
  );
  if (!Object.keys(changes).length) return { unchanged: true };
  const parsed = wellUpdateSchema.safeParse(changes);
  if (!parsed.success) return { issues: parsed.error.issues };
  return { request: { mode: "edit", id: well.id, body: parsed.data } satisfies SaveRequest };
}

export function WellEditor({ well, projectId, projectName, onClose, onSaved }: {
  well?: WellSelect;
  projectId?: string;
  projectName?: string;
  onClose: () => void;
  onSaved?: (well: WellSelect) => void;
}) {
  const client = useQueryClient();
  const [initial] = useState(() => initialValues(well, projectId));
  const [issues, setIssues] = useState<z.ZodIssue[]>([]);
  const mutation = useMutation({
    mutationFn: (request: SaveRequest) => request.mode === "create"
      ? wellApi.create(request.body)
      : wellApi.update(request.id, request.body),
    onSuccess: async (saved) => {
      client.setQueryData(wellKeys.detail(saved.id), saved);
      await client.invalidateQueries({ queryKey: wellKeys.all });
      toast.success(well ? "Well updated." : "Well created.");
      onClose();
      onSaved?.(saved);
    },
  });

  const form = useForm({
    defaultValues: { values: initial },
    onSubmit: async ({ value }) => {
      if (mutation.isPending) return;
      mutation.reset();
      setIssues([]);
      const result = buildRequest(value.values, initial, well);
      if (result.issues) { setIssues(result.issues); return; }
      if (result.unchanged) { toast.info("No changes to save."); onClose(); return; }
      if (result.request) {
        // The server still checks the parent and locks it before writing.
        mutation.mutate(result.request);
      }
    },
  });
  const parent = useQuery({
    ...projectApi.detail(initial.project_id),
    enabled: !!initial.project_id && (!!well || !!projectId),
  });
  const parentUnavailable = (!!well || !!projectId) &&
    (!parent.data || !!parent.error || parent.data.archived_at !== null);
  return (
    <Sheet title={well ? "Edit well" : "New well"}
      description="Define the well identity, drilling rig and operating settings."
      pending={mutation.isPending} onClose={onClose}>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => {
        event.preventDefault();
        if (!parentUnavailable) void form.handleSubmit();
      }}>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <form.Field name="values">
            {(field) => <WellFormFields
              values={field.state.value} issues={issues} pending={mutation.isPending}
              editing={!!well} fixedProjectName={projectId || well ? parent.data?.name ?? projectName ?? initial.project_id : undefined}
              onChange={(name, value) => { field.handleChange({ ...field.state.value, [name]: value }); setIssues([]); mutation.reset(); }}
            />}
          </form.Field>
          {parentUnavailable && <p role="status" className="text-sm text-muted-foreground">The parent project must be verified and available before saving.</p>}
          {parent.error && <Button variant="outline" onClick={() => { void parent.refetch(); }}>Retry project lookup</Button>}
          {issues.some((issue) => issue.path.length === 0) && <p role="alert" className="text-sm text-destructive">{issues.filter((issue) => issue.path.length === 0).map((issue) => issue.message).join(" ")}</p>}
          {mutation.error && <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{mutation.error.message}</p>}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t p-4">
          <Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={mutation.isPending || parentUnavailable}>{mutation.isPending ? "Saving…" : well ? "Save changes" : "Create well"}</Button>
        </footer>
      </form>
    </Sheet>
  );
}
