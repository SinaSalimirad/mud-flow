import { useQueryClient } from "@tanstack/react-query";
import {
  type WellboreGeometryProgramSectionSelect,
  wellboreGeometryProgramSectionDataSchema,
} from "validation";
import {
  type EditorField,
  formString,
  optionalNumber,
  ResourceEditor,
  requiredNumber,
} from "./resource-editor";
import { programApi, wellboreKeys } from "./wellbore.api";

const fields: EditorField[] = [
  {
    name: "planned_hole_diameter_inch",
    label: "Planned hole diameter (in)",
    numeric: true,
  },
  {
    name: "planned_casing_od_inch",
    label: "Planned casing OD (in)",
    numeric: true,
    hint: "Blank means unspecified, not confirmed open hole.",
  },
  {
    name: "planned_section_td_m",
    label: "Planned section TD (m)",
    numeric: true,
    hint: "Intended ending measured depth.",
  },
];

export function ProgramEditor({
  wellId,
  record,
  onClose,
}: {
  wellId: string;
  record?: WellboreGeometryProgramSectionSelect;
  onClose: () => void;
}) {
  const client = useQueryClient();
  return (
    <ResourceEditor
      title={record ? "Edit program section" : "Add program section"}
      description="Define an independent planned drilling and casing section."
      initial={{
        planned_hole_diameter_inch: formString(
          record?.planned_hole_diameter_inch,
        ),
        planned_casing_od_inch: formString(record?.planned_casing_od_inch),
        planned_section_td_m: formString(record?.planned_section_td_m),
      }}
      fields={fields}
      parse={(values) =>
        wellboreGeometryProgramSectionDataSchema.safeParse({
          planned_hole_diameter_inch: requiredNumber(
            values.planned_hole_diameter_inch,
          ),
          planned_casing_od_inch: optionalNumber(values.planned_casing_od_inch),
          planned_section_td_m: requiredNumber(values.planned_section_td_m),
        })
      }
      save={async (data) => {
        if (record) {
          const patch = {
            planned_hole_diameter_inch:
              record.planned_hole_diameter_inch !==
              data.planned_hole_diameter_inch
                ? data.planned_hole_diameter_inch
                : undefined,
            planned_casing_od_inch:
              record.planned_casing_od_inch !== data.planned_casing_od_inch
                ? data.planned_casing_od_inch
                : undefined,
            planned_section_td_m:
              record.planned_section_td_m !== data.planned_section_td_m
                ? data.planned_section_td_m
                : undefined,
          };
          if (Object.values(patch).every((value) => value === undefined))
            return false;
          await programApi.update(wellId, record.id, patch);
        } else {
          await programApi.create(wellId, data);
        }
        await client.invalidateQueries({
          queryKey: wellboreKeys.program(wellId),
          exact: true,
        });
        return true;
      }}
      onClose={onClose}
    />
  );
}
