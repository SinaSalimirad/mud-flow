import {
  rigTypes,
  wellDesignations,
  wellStatuses,
  wellTypes,
} from "validation";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectSelect } from "./project-select";

export type WellFormValues = {
  project_id: string;
  name: string;
  designation: string;
  well_type: string;
  status: string;
  spud_date: string;
  rig_name: string;
  rig_type: string;
  water_depth: string;
};

type FieldName = keyof WellFormValues;
type Props = {
  values: WellFormValues;
  issues: z.ZodIssue[];
  pending: boolean;
  editing: boolean;
  fixedProjectName?: string;
  onChange: (name: FieldName, value: string) => void;
};

function FieldError({ name, issues }: { name: FieldName; issues: z.ZodIssue[] }) {
  const messages = issues.filter((issue) => issue.path[0] === name).map((issue) => issue.message);
  if (!messages.length) return null;
  return <p id={`well-${name}-error`} role="alert" className="text-xs text-destructive">{messages.join(" ")}</p>;
}

function TextField({ name, label, props, type = "text", required = false }: {
  name: FieldName;
  label: string;
  props: Props;
  type?: string;
  required?: boolean;
}) {
  const invalid = props.issues.some((issue) => issue.path[0] === name);
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={`well-${name}`} className="block text-sm font-medium">{label}{required ? " *" : ""}</label>
      <Input id={`well-${name}`} type={type} value={props.values[name]} disabled={props.pending}
        aria-required={required} aria-invalid={invalid} aria-describedby={invalid ? `well-${name}-error` : undefined}
        inputMode={name === "water_depth" ? "decimal" : undefined}
        onChange={(event) => props.onChange(name, event.target.value)} />
      <FieldError name={name} issues={props.issues} />
    </div>
  );
}

function EnumField({ name, label, options, props, disabled }: {
  name: FieldName;
  label: string;
  options: readonly string[];
  props: Props;
  disabled?: boolean;
}) {
  const invalid = props.issues.some((issue) => issue.path[0] === name);
  return (
    <div className="space-y-1.5">
      <label htmlFor={`well-${name}`} className="block text-sm font-medium">{label} *</label>
      <select id={`well-${name}`} value={props.values[name]} disabled={props.pending || disabled}
        aria-invalid={invalid} aria-describedby={invalid ? `well-${name}-error` : undefined}
        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm capitalize disabled:opacity-50"
        onChange={(event) => props.onChange(name, event.target.value)}>
        <option value="" disabled>Choose {label.toLowerCase()}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      <FieldError name={name} issues={props.issues} />
    </div>
  );
}

export function WellFormFields(props: Props) {
  const { values, issues, pending, editing, fixedProjectName, onChange } = props;
  const onshore = values.rig_type === "onshore";
  return (
    <>
      <section aria-labelledby="well-identity-heading" className="space-y-4">
        <h3 id="well-identity-heading" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Well identity</h3>
        <div className="space-y-1.5">
          <label htmlFor="well-project" className="block text-sm font-medium">Project *</label>
          {editing || fixedProjectName ? (
            <Input id="well-project" disabled value={fixedProjectName ?? values.project_id} />
          ) : (
            <ProjectSelect id="well-project" value={values.project_id} onChange={(value) => onChange("project_id", value)} disabled={pending} availableOnly />
          )}
          <p className="text-xs text-muted-foreground">The parent project cannot be changed after creation.</p>
          <FieldError name="project_id" issues={issues} />
        </div>
        <TextField name="name" label="Well name" required props={props} />
        <div className="grid gap-4 sm:grid-cols-2">
          <EnumField name="designation" label="Designation" options={wellDesignations} props={props} />
          <EnumField name="well_type" label="Well type" options={wellTypes} props={props} />
          <TextField name="spud_date" label="Spud date" type="date" required props={props} />
          <EnumField name="status" label="Status" options={wellStatuses} disabled={!editing} props={props} />
        </div>
        {!editing && <p className="text-xs text-muted-foreground">New wells start as pending.</p>}
      </section>
      <section aria-labelledby="well-rig-heading" className="space-y-4 border-t pt-5">
        <h3 id="well-rig-heading" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rig & environment</h3>
        <TextField name="rig_name" label="Rig name" required props={props} />
        <EnumField name="rig_type" label="Rig type" options={rigTypes} props={props} />
        {values.rig_type === "offshore" && (
          <div className="space-y-2">
            <TextField name="water_depth" label="Water depth" props={props} />
            <p className="text-xs text-muted-foreground">Optional non-negative stored value, up to five decimal places. The historical unit is not established; verify the intended unit before recording depth. No conversion is applied.</p>
          </div>
        )}
        {onshore && values.water_depth.trim() !== "" && (
          <div className="space-y-2 rounded-md border p-3">
            <p className="text-sm">Existing water depth: {values.water_depth}</p>
            <p className="text-xs text-muted-foreground">Onshore wells require an empty depth. Clear it explicitly to continue.</p>
            <Button variant="outline" size="sm" disabled={pending} onClick={() => onChange("water_depth", "")}>Clear water depth</Button>
            <FieldError name="water_depth" issues={issues} />
          </div>
        )}
      </section>
    </>
  );
}
