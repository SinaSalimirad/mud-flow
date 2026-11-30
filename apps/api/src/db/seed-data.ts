import {
  wellboreGeometryIntervalDataSchema,
  wellboreGeometryProgramSectionDataSchema,
  wellboreSurveyStationDataSchema,
} from "validation";

export const demoProjectId = "d3500000-0000-4000-8000-000000000001";
export const demoWellId = "d3500000-0000-4000-8000-000000000002";
export const demoOrganizationId = "d3500000-0000-4000-8000-000000000003";
// Fictional fixture date, not a backfill or a historical field measurement.
export const demoSpudDate = "2026-07-28";

// Illustrative directional well data, not an engineering design or field measurements.
export const demoIntervals = wellboreGeometryIntervalDataSchema.array().parse([
  {
    section_type: "conductor",
    top_md_m: 0,
    bottom_md_m: 80,
    outer_diameter_inch: 30,
    bore_diameter_inch: 28,
    linear_weight_lb_ft: 310,
    grade: "X52",
  },
  {
    section_type: "casing",
    top_md_m: 0,
    bottom_md_m: 600,
    outer_diameter_inch: 20,
    bore_diameter_inch: 19.124,
    linear_weight_lb_ft: 133,
    grade: "K55",
  },
  {
    section_type: "casing",
    top_md_m: 0,
    bottom_md_m: 1800,
    outer_diameter_inch: 13.375,
    bore_diameter_inch: 12.415,
    linear_weight_lb_ft: 72,
    grade: "N80",
  },
  {
    section_type: "casing",
    top_md_m: 0,
    bottom_md_m: 3000,
    outer_diameter_inch: 9.625,
    bore_diameter_inch: 8.535,
    linear_weight_lb_ft: 53.5,
    grade: "P110",
  },
  {
    section_type: "liner",
    top_md_m: 2800,
    bottom_md_m: 3800,
    outer_diameter_inch: 7,
    bore_diameter_inch: 6.184,
    linear_weight_lb_ft: 29,
    grade: "P110",
  },
  {
    section_type: "open-hole",
    top_md_m: 3800,
    bottom_md_m: 4200,
    outer_diameter_inch: null,
    bore_diameter_inch: 6.125,
    linear_weight_lb_ft: null,
    grade: null,
  },
]);

export const demoProgram = wellboreGeometryProgramSectionDataSchema
  .array()
  .parse([
    {
      planned_hole_diameter_inch: 36,
      planned_casing_od_inch: 30,
      planned_section_td_m: 80,
    },
    {
      planned_hole_diameter_inch: 26,
      planned_casing_od_inch: 20,
      planned_section_td_m: 600,
    },
    {
      planned_hole_diameter_inch: 17.5,
      planned_casing_od_inch: 13.375,
      planned_section_td_m: 1800,
    },
    {
      planned_hole_diameter_inch: 12.25,
      planned_casing_od_inch: 9.625,
      planned_section_td_m: 3000,
    },
    {
      planned_hole_diameter_inch: 8.5,
      planned_casing_od_inch: 7,
      planned_section_td_m: 3800,
    },
    {
      planned_hole_diameter_inch: 6.125,
      planned_casing_od_inch: null,
      planned_section_td_m: 4500,
    },
  ]);

export const demoSurvey = wellboreSurveyStationDataSchema.array().parse([
  { md_m: 0, inclination_deg: 0, azimuth_deg: 0 },
  { md_m: 300, inclination_deg: 0, azimuth_deg: 0 },
  { md_m: 600, inclination_deg: 0.5, azimuth_deg: 45 },
  { md_m: 900, inclination_deg: 3, azimuth_deg: 45 },
  { md_m: 1200, inclination_deg: 9, azimuth_deg: 46 },
  { md_m: 1500, inclination_deg: 15, azimuth_deg: 47 },
  { md_m: 1800, inclination_deg: 21, azimuth_deg: 48 },
  { md_m: 2100, inclination_deg: 27, azimuth_deg: 49 },
  { md_m: 2400, inclination_deg: 33, azimuth_deg: 50 },
  { md_m: 2700, inclination_deg: 39, azimuth_deg: 51 },
  { md_m: 3000, inclination_deg: 45, azimuth_deg: 52 },
  { md_m: 3300, inclination_deg: 51, azimuth_deg: 53 },
  { md_m: 3600, inclination_deg: 57, azimuth_deg: 54 },
  { md_m: 3800, inclination_deg: 61, azimuth_deg: 55 },
  { md_m: 4000, inclination_deg: 65, azimuth_deg: 55 },
  { md_m: 4200, inclination_deg: 65, azimuth_deg: 55 },
]);
