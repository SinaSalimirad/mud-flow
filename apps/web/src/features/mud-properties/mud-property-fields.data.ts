import type { MudPropertySample } from "validation";

export const sampleFieldGroups = [
  {
    "title": "General measurements",
    "fields": [
      [
        "depth_md_m",
        "Measured depth (m)"
      ],
      [
        "tvd_m",
        "TVD (m)"
      ],
      [
        "flowline_temp_f",
        "Flowline temperature (°F)"
      ],
      [
        "mud_weight_pcf",
        "Mud weight (pcf)"
      ],
      [
        "mud_weight_temp_f",
        "Mud weight test temperature (°F)"
      ],
      [
        "funnel_sec_per_qt",
        "Marsh funnel (s/qt)"
      ]
    ]
  },
  {
    "title": "Rheology & gels",
    "fields": [
      [
        "rheology_temp_f",
        "Rheology temperature (°F)"
      ],
      [
        "rpm_600",
        "600 RPM dial reading"
      ],
      [
        "rpm_300",
        "300 RPM dial reading"
      ],
      [
        "rpm_200",
        "200 RPM dial reading"
      ],
      [
        "rpm_100",
        "100 RPM dial reading"
      ],
      [
        "rpm_6",
        "6 RPM dial reading"
      ],
      [
        "rpm_3",
        "3 RPM dial reading"
      ],
      [
        "gel_10s",
        "10 sec gel (lb/100ft²)"
      ],
      [
        "gel_10m",
        "10 min gel (lb/100ft²)"
      ],
      [
        "gel_30m",
        "30 min gel (lb/100ft²)"
      ]
    ]
  },
  {
    "title": "Filtration",
    "fields": [
      [
        "api_fluid_loss_ml",
        "API fluid loss (mL/30 min)"
      ],
      [
        "hthp_fluid_loss_ml",
        "Reported HTHP fluid loss (mL/30 min)"
      ],
      [
        "hthp_pressure_psi",
        "HTHP test pressure (psi)"
      ],
      [
        "hthp_temp_f",
        "HTHP temperature (°F)"
      ],
      [
        "api_cake_32nd_in",
        "API cake (1/32 in)"
      ],
      [
        "hthp_cake_32nd_in",
        "HTHP cake (1/32 in)"
      ]
    ]
  },
  {
    "title": "Retort & solids",
    "fields": [
      [
        "oil_pct",
        "Oil (vol %)"
      ],
      [
        "water_pct",
        "Water (vol %)"
      ],
      [
        "retort_solids_pct",
        "Reported retort solids (vol %)"
      ],
      [
        "sand_pct",
        "Sand (vol %)"
      ],
      [
        "glycol_pct",
        "Glycol (vol %)"
      ],
      [
        "mbt_lb_bbl",
        "MBT (lb/bbl)"
      ]
    ]
  },
  {
    "title": "Chemistry & salinity",
    "fields": [
      [
        "ph",
        "pH"
      ],
      [
        "ph_temp_f",
        "pH test temperature (°F)"
      ],
      [
        "pm_ml",
        "Pm (mL)"
      ],
      [
        "pf_ml",
        "Pf (mL)"
      ],
      [
        "mf_ml",
        "Mf (mL)"
      ],
      [
        "chloride_mg_l",
        "Chlorides (mg/L)"
      ],
      [
        "hardness_mg_l",
        "Total hardness (reported mg/L)"
      ],
      [
        "calcium_mg_l",
        "Calcium (mg/L)"
      ],
      [
        "nacl_wt_pct",
        "Reported NaCl (wt %)"
      ],
      [
        "nacl_lb_bbl",
        "Reported NaCl (lb/bbl)"
      ],
      [
        "kcl_wt_pct",
        "Reported KCl (wt %)"
      ],
      [
        "kcl_lb_bbl",
        "Reported KCl (lb/bbl)"
      ],
      [
        "cacl2_wt_pct",
        "Reported CaCl₂ (wt %)"
      ],
      [
        "cacl2_lb_bbl",
        "Reported CaCl₂ (lb/bbl)"
      ],
      [
        "electrical_stability_v",
        "Electrical stability (V)"
      ],
      [
        "lime_lb_bbl",
        "Lime content (lb/bbl)"
      ]
    ]
  }
] as const satisfies readonly { title: string; fields: readonly (readonly [keyof MudPropertySample, string])[] }[];
export type SampleNumericField = (typeof sampleFieldGroups)[number]["fields"][number][0];
