import { useQueryClient } from "@tanstack/react-query";
import {
  type WellboreSurveyStationSelect,
  wellboreSurveyStationDataSchema,
} from "validation";
import {
  type EditorField,
  formString,
  ResourceEditor,
  requiredNumber,
} from "./resource-editor";
import { surveyApi, wellboreKeys } from "./wellbore.api";

const fields: EditorField[] = [
  { name: "md_m", label: "Measured depth (m)", numeric: true },
  {
    name: "inclination_deg",
    label: "Inclination (°)",
    numeric: true,
    hint: "0–180° from downward vertical.",
  },
  {
    name: "azimuth_deg",
    label: "Azimuth (°)",
    numeric: true,
    hint: "Clockwise from north reference; 0 to less than 360°.",
  },
];

export function SurveyEditor({
  wellId,
  record,
  onClose,
}: {
  wellId: string;
  record?: WellboreSurveyStationSelect;
  onClose: () => void;
}) {
  const client = useQueryClient();
  return (
    <ResourceEditor
      title={record ? "Edit survey station" : "Add survey station"}
      description="Enter measured survey inputs. Trajectory and TVD are not calculated in this version."
      initial={{
        md_m: formString(record?.md_m),
        inclination_deg: formString(record?.inclination_deg),
        azimuth_deg: formString(record?.azimuth_deg),
      }}
      fields={fields}
      parse={(values) =>
        wellboreSurveyStationDataSchema.safeParse({
          md_m: requiredNumber(values.md_m),
          inclination_deg: requiredNumber(values.inclination_deg),
          azimuth_deg: requiredNumber(values.azimuth_deg),
        })
      }
      save={async (data) => {
        if (record) {
          const patch = {
            md_m: record.md_m !== data.md_m ? data.md_m : undefined,
            inclination_deg:
              record.inclination_deg !== data.inclination_deg
                ? data.inclination_deg
                : undefined,
            azimuth_deg:
              record.azimuth_deg !== data.azimuth_deg
                ? data.azimuth_deg
                : undefined,
          };
          if (Object.values(patch).every((value) => value === undefined))
            return false;
          await surveyApi.update(wellId, record.id, patch);
        } else {
          await surveyApi.create(wellId, data);
        }
        await client.invalidateQueries({
          queryKey: wellboreKeys.survey(wellId),
          exact: true,
        });
        return true;
      }}
      onClose={onClose}
    />
  );
}
