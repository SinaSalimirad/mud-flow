import { useQueryClient } from "@tanstack/react-query";
import {
  type WellboreGeometryIntervalData,
  type WellboreGeometryIntervalSelect,
  type WellboreGeometryIntervalUpdate,
  wellboreGeometryIntervalDataSchema,
  wellboreSectionTypes,
} from "validation";
import { drillStringKeys } from "@/features/drill-string/drill-string.api";
import {
  type EditorField,
  formString,
  optionalNumber,
  ResourceEditor,
  requiredNumber,
} from "./resource-editor";
import { intervalApi, wellboreKeys } from "./wellbore.api";

const fields: EditorField[] = [
  {
    name: "section_type",
    label: "Section type",
    options: wellboreSectionTypes.map((type) => ({
      value: type,
      label:
        type === "open-hole"
          ? "Open hole"
          : type.charAt(0).toUpperCase() + type.slice(1),
    })),
  },
  {
    name: "top_md_m",
    label: "Top MD (m)",
    numeric: true,
    hint: "Starting measured depth",
  },
  { name: "bottom_md_m", label: "Bottom MD (m)", numeric: true },
  {
    name: "outer_diameter_inch",
    label: "Outside diameter (in)",
    numeric: true,
    tubularOnly: true,
  },
  { name: "bore_diameter_inch", label: "Inside diameter (in)", numeric: true },
  {
    name: "linear_weight_lb_ft",
    label: "Linear weight (lb/ft)",
    numeric: true,
    tubularOnly: true,
  },
  { name: "grade", label: "Material grade", tubularOnly: true },
];

function changedFields(
  record: WellboreGeometryIntervalSelect,
  data: WellboreGeometryIntervalData,
): WellboreGeometryIntervalUpdate {
  return {
    section_type:
      record.section_type !== data.section_type ? data.section_type : undefined,
    top_md_m: record.top_md_m !== data.top_md_m ? data.top_md_m : undefined,
    bottom_md_m:
      record.bottom_md_m !== data.bottom_md_m ? data.bottom_md_m : undefined,
    outer_diameter_inch:
      record.outer_diameter_inch !== data.outer_diameter_inch
        ? data.outer_diameter_inch
        : undefined,
    bore_diameter_inch:
      record.bore_diameter_inch !== data.bore_diameter_inch
        ? data.bore_diameter_inch
        : undefined,
    linear_weight_lb_ft:
      record.linear_weight_lb_ft !== data.linear_weight_lb_ft
        ? data.linear_weight_lb_ft
        : undefined,
    grade: record.grade !== data.grade ? data.grade : undefined,
  };
}

export function GeometryEditor({
  wellId,
  record,
  onClose,
}: {
  wellId: string;
  record?: WellboreGeometryIntervalSelect;
  onClose: () => void;
}) {
  const client = useQueryClient();
  return (
    <ResourceEditor
      title={record ? "Edit geometry interval" : "Add geometry interval"}
      description="Define a physical tubular or open-hole interval. Depths are measured from the well datum."
      initial={{
        section_type: record?.section_type ?? "casing",
        top_md_m: formString(record?.top_md_m),
        bottom_md_m: formString(record?.bottom_md_m),
        outer_diameter_inch: formString(record?.outer_diameter_inch),
        bore_diameter_inch: formString(record?.bore_diameter_inch),
        linear_weight_lb_ft: formString(record?.linear_weight_lb_ft),
        grade: formString(record?.grade),
      }}
      fields={fields}
      parse={(values) =>
        wellboreGeometryIntervalDataSchema.safeParse({
          section_type: values.section_type,
          top_md_m: requiredNumber(values.top_md_m),
          bottom_md_m: requiredNumber(values.bottom_md_m),
          outer_diameter_inch: optionalNumber(values.outer_diameter_inch),
          bore_diameter_inch: requiredNumber(values.bore_diameter_inch),
          linear_weight_lb_ft: optionalNumber(values.linear_weight_lb_ft),
          grade: values.grade === "" ? null : values.grade,
        })
      }
      save={async (data) => {
        if (record) {
          const patch = changedFields(record, data);
          if (Object.values(patch).every((value) => value === undefined))
            return false;
          await intervalApi.update(wellId, record.id, patch);
        } else {
          await intervalApi.create(wellId, data);
        }
        await Promise.all([
          client.invalidateQueries({ queryKey: wellboreKeys.intervals(wellId), exact: true }),
          client.invalidateQueries({ queryKey: drillStringKeys.annularScope(wellId) }),
        ]);
        return true;
      }}
      onClose={onClose}
    />
  );
}
