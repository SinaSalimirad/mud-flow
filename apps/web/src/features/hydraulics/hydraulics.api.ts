import { type HydraulicsPreview, hydraulicsResultSchema } from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export function previewHydraulics(wellId: string, input: HydraulicsPreview) {
  return getApi().api.v1.wells({ wellId }).hydraulics.preview.post(input)
    .then((result) => readResponse(result, hydraulicsResultSchema));
}
