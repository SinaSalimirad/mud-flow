import { projectStatuses } from "validation";
import type { z } from "zod";
import { Input } from "@/components/ui/input";

export type ProjectFormValues = {
  organizationId: string;
  name: string;
  field: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  currency: string;
};

type FieldName = keyof ProjectFormValues;
type Props = {
  values: ProjectFormValues;
  issues: z.ZodIssue[];
  pending: boolean;
  editing: boolean;
  onChange: (name: FieldName, value: string) => void;
};

const currencies = [
  "USD",
  "EUR",
  "GBP",
  "IRR",
  "CNY",
  "JPY",
  "AED",
  "OMR",
  "SAR",
  "IQD",
];

function FieldError({
  name,
  issues,
}: {
  name: FieldName;
  issues: z.ZodIssue[];
}) {
  const messages = issues
    .filter((issue) => issue.path[0] === name)
    .map((issue) => issue.message);
  if (messages.length === 0) return null;
  return (
    <p
      id={`project-${name}-error`}
      role="alert"
      className="text-xs text-destructive"
    >
      {messages.join(" ")}
    </p>
  );
}

function TextField({
  name,
  label,
  type = "text",
  required,
  maxLength,
  placeholder,
  list,
  props,
}: {
  name: FieldName;
  label: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  list?: string;
  props: Props;
}) {
  const invalid = props.issues.some((issue) => issue.path[0] === name);
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={`project-${name}`} className="block text-sm font-medium">
        {label}
        {required ? " *" : ""}
      </label>
      <Input
        id={`project-${name}`}
        type={type}
        value={props.values[name]}
        disabled={props.pending || (name === "organizationId" && props.editing)}
        aria-required={required}
        aria-invalid={invalid}
        aria-describedby={invalid ? `project-${name}-error` : undefined}
        maxLength={maxLength}
        placeholder={placeholder}
        list={list}
        onChange={(event) =>
          props.onChange(
            name,
            name === "currency"
              ? event.target.value.toUpperCase()
              : event.target.value,
          )
        }
      />
      <FieldError name={name} issues={props.issues} />
    </div>
  );
}

export function ProjectFormFields(props: Props) {
  const { values, issues, pending, editing, onChange } = props;
  return (
    <>
      <section aria-labelledby="project-general-heading" className="space-y-4">
        <h3
          id="project-general-heading"
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          General information
        </h3>
        <TextField
          name="name"
          label="Project name"
          required
          maxLength={255}
          placeholder="Project name"
          props={props}
        />
        <TextField
          name="field"
          label="Oilfield"
          required
          placeholder="Oilfield name"
          props={props}
        />
        <div className="space-y-1.5">
          <TextField
            name="organizationId"
            label="Organization UUID"
            required
            placeholder="Existing organization UUID"
            props={props}
          />
          <p className="text-xs text-muted-foreground">
            Organization management and authorization are not yet implemented.
            The identifier cannot be changed after creation.
          </p>
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="project-description"
            className="block text-sm font-medium"
          >
            Description
          </label>
          <textarea
            id="project-description"
            rows={4}
            value={values.description}
            disabled={pending}
            placeholder="Project scope and details"
            onChange={(event) => onChange("description", event.target.value)}
            className="w-full rounded-md border border-input bg-background p-3 text-sm focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          />
          <FieldError name="description" issues={issues} />
        </div>
      </section>
      <section
        aria-labelledby="project-schedule-heading"
        className="space-y-4 border-t pt-5"
      >
        <h3
          id="project-schedule-heading"
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Schedule & settings
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="startDate"
            label="Start date"
            type="date"
            props={props}
          />
          <TextField
            name="endDate"
            label="End date"
            type="date"
            props={props}
          />
          <div className="space-y-1.5">
            <TextField
              name="currency"
              label="Currency code"
              maxLength={3}
              placeholder="e.g. USD"
              list="project-currencies"
              props={props}
            />
            <datalist id="project-currencies">
              {currencies.map((currency) => (
                <option key={currency} value={currency} />
              ))}
            </datalist>
            <p className="text-xs text-muted-foreground">
              Optional three-letter code.
            </p>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="project-status"
              className="block text-sm font-medium"
            >
              Status
            </label>
            <select
              id="project-status"
              value={values.status}
              disabled={!editing || pending}
              aria-invalid={issues.some((issue) => issue.path[0] === "status")}
              onChange={(event) => onChange("status", event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm capitalize disabled:opacity-50"
            >
              {projectStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <FieldError name="status" issues={issues} />
            {!editing && (
              <p className="text-xs text-muted-foreground">
                New projects start as pending.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
