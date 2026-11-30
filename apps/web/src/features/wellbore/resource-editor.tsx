import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";

export type FormValues = Record<string, string>;
export type EditorField = {
  name: string;
  label: string;
  hint?: string;
  numeric?: boolean;
  options?: readonly { label: string; value: string }[];
  tubularOnly?: boolean;
};

type EditorProps<T> = {
  title: string;
  description: string;
  initial: FormValues;
  fields: EditorField[];
  parse: (values: FormValues) => z.ZodSafeParseResult<T>;
  save: (data: T) => Promise<boolean>;
  onClose: () => void;
};

export function ResourceEditor<T>(props: EditorProps<T>) {
  const [issues, setIssues] = useState<z.ZodIssue[]>([]);
  const mutation = useMutation({
    mutationFn: props.save,
    onSuccess: (changed) => {
      toast.success(changed ? "Record saved." : "No changes to save.");
      props.onClose();
    },
  });
  const form = useForm({
    defaultValues: { values: props.initial },
    onSubmit: async ({ value }) => {
      mutation.reset();
      const parsed = props.parse(value.values);
      if (!parsed.success) {
        setIssues(parsed.error.issues);
        return;
      }
      setIssues([]);
      // The mutation exposes server-side failures without closing the editor.
      mutation.mutate(parsed.data);
    },
  });
  const generalIssues = issues.filter(
    (issue) => !props.fields.some((field) => field.name === issue.path[0]),
  );
  return (
    <Sheet
      title={props.title}
      description={props.description}
      onClose={props.onClose}
      pending={mutation.isPending}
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
            {(field) => {
              const values = field.state.value;
              const openHole = values.section_type === "open-hole";
              const clearTubular =
                openHole &&
                props.fields.some(
                  (item) => item.tubularOnly && !!values[item.name],
                );
              return (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {props.fields.map((item) => {
                      const errors = issues.filter(
                        (issue) => issue.path[0] === item.name,
                      );
                      const id = `editor-${item.name}`;
                      const change = (value: string) => {
                        field.handleChange({ ...values, [item.name]: value });
                        setIssues([]);
                        mutation.reset();
                      };
                      const disabled =
                        mutation.isPending || (openHole && item.tubularOnly);
                      return (
                        <div
                          key={item.name}
                          className={
                            item.options
                              ? "space-y-1.5 sm:col-span-2"
                              : "space-y-1.5"
                          }
                        >
                          <label
                            htmlFor={id}
                            className="block text-sm font-medium"
                          >
                            {openHole && item.name === "bore_diameter_inch"
                              ? "Hole diameter (in)"
                              : item.label}
                          </label>
                          {item.options ? (
                            <select
                              id={id}
                              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                              value={values[item.name] ?? ""}
                              disabled={disabled}
                              onChange={(event) => change(event.target.value)}
                            >
                              {item.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              id={id}
                              inputMode={item.numeric ? "decimal" : "text"}
                              value={values[item.name] ?? ""}
                              disabled={disabled}
                              onChange={(event) => change(event.target.value)}
                              aria-invalid={errors.length > 0}
                              aria-describedby={
                                errors.length
                                  ? `${id}-error`
                                  : item.hint
                                    ? `${id}-hint`
                                    : undefined
                              }
                              placeholder={
                                openHole && item.tubularOnly
                                  ? "Not applicable"
                                  : undefined
                              }
                            />
                          )}
                          {item.hint && (
                            <p
                              id={`${id}-hint`}
                              className="text-xs text-muted-foreground"
                            >
                              {item.hint}
                            </p>
                          )}
                          {errors.length > 0 && (
                            <p
                              id={`${id}-error`}
                              className="text-xs text-destructive"
                              role="alert"
                            >
                              {errors.map((error) => error.message).join(" ")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {openHole && (
                    <div className="rounded-md border bg-muted/40 p-3 text-sm">
                      <p>
                        Open-hole intervals cannot retain outside diameter,
                        linear weight or grade.
                      </p>
                      {clearTubular && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-3"
                          disabled={mutation.isPending}
                          onClick={() => {
                            field.handleChange({
                              ...values,
                              outer_diameter_inch: "",
                              linear_weight_lb_ft: "",
                              grade: "",
                            });
                            setIssues([]);
                            mutation.reset();
                          }}
                        >
                          Clear tubular properties
                        </Button>
                      )}
                    </div>
                  )}
                </>
              );
            }}
          </form.Field>
          {generalIssues.map((issue, index) => (
            <p
              key={`${index}-${issue.message}`}
              role="alert"
              className="text-sm text-destructive"
            >
              {issue.message}
            </p>
          ))}
          {mutation.error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {mutation.error.message}
            </div>
          )}
        </div>
        <footer className="flex justify-end gap-2 border-t p-4">
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={props.onClose}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Save record"}
          </Button>
        </footer>
      </form>
    </Sheet>
  );
}

// Blank required values must fail the shared schema; never coerce them to zero.
export function requiredNumber(value: string | undefined): number {
  const normalized = value?.trim() ?? "";
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)
    ? Number(normalized)
    : Number.NaN;
}

export function optionalNumber(value: string | undefined): number | null {
  return value?.trim() ? requiredNumber(value) : null;
}

export function formString(value: string | number | null | undefined): string {
  return value == null ? "" : String(value);
}
