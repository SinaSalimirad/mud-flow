import type { z } from "zod";
import { Input } from "@/components/ui/input";

export type EditorField = {
  name: string;
  label: string;
  hint?: string;
  numeric?: boolean;
  options?: readonly { label: string; value: string }[];
  tubularOnly?: boolean;
};

type EditorInputProps = {
  item: EditorField;
  value: string;
  openHole: boolean;
  pending: boolean;
  issues: z.ZodIssue[];
  onChange: (value: string) => void;
};

export function EditorInput({
  item,
  value,
  openHole,
  pending,
  issues,
  onChange,
}: EditorInputProps) {
  const id = `editor-${item.name}`;
  const errors = issues.filter((issue) => issue.path[0] === item.name);
  const disabled = pending || (openHole && item.tubularOnly);
  let descriptionId: string | undefined;
  if (item.hint) descriptionId = `${id}-hint`;
  if (errors.length > 0) descriptionId = `${id}-error`;
  const controlProps = {
    id,
    value,
    disabled,
    "aria-invalid": errors.length > 0,
    "aria-describedby": descriptionId,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => onChange(event.target.value),
  };
  return (
    <div className={item.options ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
      <label htmlFor={id} className="block text-sm font-medium">
        {openHole && item.name === "bore_diameter_inch"
          ? "Hole diameter (in)"
          : item.label}
      </label>
      {item.options ? (
        <select
          {...controlProps}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          {item.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <Input
          {...controlProps}
          inputMode={item.numeric ? "decimal" : "text"}
          placeholder={
            openHole && item.tubularOnly ? "Not applicable" : undefined
          }
        />
      )}
      {item.hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {item.hint}
        </p>
      )}
      {errors.length > 0 && (
        <p id={`${id}-error`} className="text-xs text-destructive" role="alert">
          {errors.map((error) => error.message).join(" ")}
        </p>
      )}
    </div>
  );
}
