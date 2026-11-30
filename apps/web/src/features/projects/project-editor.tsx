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
  projectUpdateSchema,
} from "validation";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import {
  ProjectFormFields,
  type ProjectFormValues,
} from "./project-form-fields";
import { projectApi, projectKeys } from "./projects.api";

function initialValues(project?: Project): ProjectFormValues {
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

type SaveRequest =
  | { mode: "create"; body: ProjectCreate }
  | { mode: "edit"; id: string; body: ProjectUpdate };

function optionalText(value: string) {
  return value.trim() === "" ? null : value;
}

function editableValues(values: ProjectFormValues) {
  return {
    name: values.name,
    field: values.field,
    description: optionalText(values.description),
    startDate: optionalText(values.startDate),
    endDate: optionalText(values.endDate),
    currency: optionalText(values.currency),
  };
}

export function ProjectEditor({
  project,
  onClose,
  onSaved,
}: {
  project?: Project;
  onClose: () => void;
  onSaved?: (project: Project) => void;
}) {
  const client = useQueryClient();
  const [issues, setIssues] = useState<z.ZodIssue[]>([]);
  // Keep the original edit snapshot stable when the detail query refreshes.
  const [initial] = useState(() => initialValues(project));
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
      onSaved?.(saved);
    },
  });

  function submit(values: ProjectFormValues) {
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

    // Only dirty controls are persisted; explicit null clears optional values.
    const changes = Object.fromEntries(
      Object.entries(complete.data).filter(([key]) => {
        const field = key as keyof ProjectFormValues;
        return values[field] !== initial[field];
      }),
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
    onSubmit: ({ value }) => {
      if (!mutation.isPending) submit(value.values);
    },
  });

  return (
    <Sheet
      title={project ? "Edit project" : "New project"}
      description="Define the drilling project and its operating settings."
      pending={mutation.isPending}
      onClose={onClose}
    >
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <form.Field name="values">
            {(field) => (
              <ProjectFormFields
                values={field.state.value}
                issues={issues}
                pending={mutation.isPending}
                editing={!!project}
                onChange={(name, value) => {
                  field.handleChange({ ...field.state.value, [name]: value });
                  setIssues([]);
                  mutation.reset();
                }}
              />
            )}
          </form.Field>
          {issues.some((issue) => issue.path.length === 0) && (
            <p role="alert" className="text-sm text-destructive">
              {issues
                .filter((issue) => issue.path.length === 0)
                .map((issue) => issue.message)
                .join(" ")}
            </p>
          )}
          {mutation.error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {mutation.error.message}
            </div>
          )}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t p-4">
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? "Saving…"
              : project
                ? "Save changes"
                : "Create project"}
          </Button>
        </footer>
      </form>
    </Sheet>
  );
}
