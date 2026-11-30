import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  type Project,
  type ProjectCreate,
  type ProjectUpdate,
  projectCreateSchema,
  projectDataSchema,
  projectStatuses,
  projectUpdateSchema,
} from "validation";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { projectApi, projectKeys } from "./projects.api";

function initialValues(project?: Project) {
  return {
    organizationId: project?.organizationId ?? "",
    name: project?.name ?? "",
    field: project?.field ?? "",
    description: project?.description ?? "",
    status: project?.status ?? "pending",
    startDate: project?.startDate ?? "",
    endDate: project?.endDate ?? "",
    currency: project?.currency ?? "",
  };
}
type FormValues = ReturnType<typeof initialValues>;
type SaveRequest =
  | { mode: "create"; body: ProjectCreate }
  | { mode: "edit"; id: string; body: ProjectUpdate };

function optionalText(value: string) {
  return value.trim() === "" ? null : value;
}

function editableValues(values: FormValues) {
  return {
    name: values.name,
    field: values.field,
    description: optionalText(values.description),
    startDate: optionalText(values.startDate),
    endDate: optionalText(values.endDate),
    currency: optionalText(values.currency),
  };
}

const fields = [
  { name: "name", label: "Project name", type: "text", required: true },
  { name: "field", label: "Oilfield", type: "text", required: true },
  { name: "startDate", label: "Start date", type: "date", required: false },
  { name: "endDate", label: "End date", type: "date", required: false },
  { name: "currency", label: "Currency (ISO code)", type: "text", required: false },
] as const;

export function ProjectEditor({
  project,
  onClose,
}: {
  project?: Project;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const [issues, setIssues] = useState<z.ZodIssue[]>([]);
  const initial = initialValues(project);
  const mutation = useMutation({
    mutationFn: (request: SaveRequest) =>
      request.mode === "create"
        ? projectApi.create(request.body)
        : projectApi.update(request.id, request.body),
    onSuccess: async (saved) => {
      client.setQueryData(projectKeys.detail(saved.id), saved);
      await Promise.all([
        client.invalidateQueries({ queryKey: projectKeys.all }),
        client.invalidateQueries({ queryKey: ["wells"] }),
      ]);
      toast.success(project ? "Project updated." : "Project created.");
      onClose();
    },
  });

  function submit(values: FormValues) {
    mutation.reset();
    setIssues([]);
    const data = editableValues(values);
    if (!project) {
      const parsed = projectCreateSchema.safeParse({
        ...data,
        organizationId: values.organizationId,
      });
      if (!parsed.success) {
        setIssues(parsed.error.issues);
        return;
      }
      mutation.mutate({ mode: "create", body: parsed.data });
      return;
    }

    const complete = projectDataSchema.safeParse({
      ...data,
      status: values.status,
    });
    if (!complete.success) {
      setIssues(complete.error.issues);
      return;
    }

    // Send only changed controls; the service merges with the locked current record.
    const changes = Object.fromEntries(
      Object.entries(complete.data).filter(
        ([key]) => values[key as keyof FormValues] !== initial[key as keyof FormValues],
      ),
    );
    if (Object.keys(changes).length === 0) {
      toast.info("No changes to save.");
      onClose();
      return;
    }
    const parsed = projectUpdateSchema.safeParse(changes);
    if (!parsed.success) {
      setIssues(parsed.error.issues);
      return;
    }
    mutation.mutate({ mode: "edit", id: project.id, body: parsed.data });
  }

  const form = useForm({
    defaultValues: { values: initial },
    onSubmit: ({ value }) => submit(value.values),
  });
  const fieldErrors = (name: string) =>
    issues.filter((issue) => issue.path[0] === name).map((issue) => issue.message).join(" ");
  return (
    <Sheet
      title={project ? "Edit project" : "New project"}
      description="Manage the project identity, schedule and operating field."
      pending={mutation.isPending}
      onClose={onClose}
    >
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <form.Field name="values">
            {(field) => {
              const values = field.state.value;
              function change(name: keyof FormValues, value: string) {
                field.handleChange({ ...values, [name]: value });
                setIssues([]);
                mutation.reset();
              }
              return (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="project-organization" className="block text-sm font-medium">
                      Organization UUID
                    </label>
                    <Input id="project-organization" value={values.organizationId}
                      disabled={!!project || mutation.isPending}
                      aria-invalid={!!fieldErrors("organizationId")}
                      onChange={(event) => change("organizationId", event.target.value)}
                      placeholder="Existing organization UUID" />
                    <p className="text-xs text-muted-foreground">
                      Organization management and authorization are not yet implemented.
                    </p>
                    {fieldErrors("organizationId") && <p role="alert" className="text-xs text-destructive">{fieldErrors("organizationId")}</p>}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {fields.map((item) => (
                      <div key={item.name} className="space-y-1.5">
                        <label htmlFor={`project-${item.name}`} className="block text-sm font-medium">
                          {item.label}{item.required ? " *" : ""}
                        </label>
                        <Input id={`project-${item.name}`} type={item.type}
                          value={values[item.name]} disabled={mutation.isPending}
                          aria-invalid={!!fieldErrors(item.name)}
                          maxLength={item.name === "currency" ? 3 : item.name === "name" ? 255 : undefined}
                          onChange={(event) => change(item.name, item.name === "currency" ? event.target.value.toUpperCase() : event.target.value)} />
                        {fieldErrors(item.name) && <p role="alert" className="text-xs text-destructive">{fieldErrors(item.name)}</p>}
                      </div>
                    ))}
                    <div className="space-y-1.5">
                      <label htmlFor="project-status" className="block text-sm font-medium">Status</label>
                      <select id="project-status" value={values.status}
                        disabled={!project || mutation.isPending}
                        onChange={(event) => change("status", event.target.value)}
                        aria-invalid={!!fieldErrors("status")}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm capitalize">
                        {projectStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                      {fieldErrors("status") && <p role="alert" className="text-xs text-destructive">{fieldErrors("status")}</p>}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="project-description" className="block text-sm font-medium">Description</label>
                    <textarea id="project-description" rows={4} value={values.description}
                      disabled={mutation.isPending}
                      onChange={(event) => change("description", event.target.value)}
                      className="w-full rounded-md border border-input bg-background p-3 text-sm focus-visible:ring-2 focus-visible:ring-ring" />
                  </div>
                </>
              );
            }}
          </form.Field>
          {issues.some((issue) => issue.path.length === 0) && (
            <p role="alert" className="text-sm text-destructive">
              {issues.filter((issue) => issue.path.length === 0).map((issue) => issue.message).join(" ")}
            </p>
          )}
          {mutation.error && (
            <div role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {mutation.error.message}
            </div>
          )}
        </div>
        <footer className="flex justify-end gap-2 border-t p-4">
          <Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Save project"}
          </Button>
        </footer>
      </form>
    </Sheet>
  );
}
