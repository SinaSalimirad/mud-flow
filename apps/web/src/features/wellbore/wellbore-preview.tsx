import type {
  WellboreGeometryIntervalSelect,
  WellboreGeometryProgramSectionSelect,
  WellboreSurveyStationSelect,
} from "validation";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 4,
});
export function formatValue(value: number | string | null | undefined): string {
  if (value == null || value === "") return "—";
  return typeof value === "number" ? numberFormat.format(value) : value;
}

function depthY(md: number, max: number) {
  return 20 + (md / Math.max(1, max)) * 330;
}

function DepthGrid({ max }: { max: number }) {
  return (
    <g className="text-muted-foreground" fill="currentColor" fontSize="10">
      {Array.from({ length: 6 }, (_, index) => index).map((index) => {
        const md = (max * index) / 5;
        return (
          <g key={index}>
            <line
              x1="65"
              x2="278"
              y1={depthY(md, max)}
              y2={depthY(md, max)}
              className="stroke-border"
              strokeDasharray="3 3"
            />
            <text x="59" y={depthY(md, max) + 3} textAnchor="end">
              {formatValue(Number(md.toFixed(2)))}
            </text>
          </g>
        );
      })}
      <text x="167" y="373" textAnchor="middle">
        Measured depth (m)
      </text>
    </g>
  );
}

function Details({
  title,
  fields,
}: {
  title: string;
  fields: [string, string][];
}) {
  return (
    <div className="border-t p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm tabular-nums">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function ActualPreview({
  records,
  selected,
}: {
  records: WellboreGeometryIntervalSelect[];
  selected?: WellboreGeometryIntervalSelect;
}) {
  const max = records.reduce(
    (value, row) => Math.max(value, row.bottom_md_m),
    0,
  );
  const diameter = records.reduce(
    (value, row) =>
      Math.max(value, row.outer_diameter_inch ?? row.bore_diameter_inch),
    1,
  );
  // Draw each persisted physical interval at its own MD; overlapping tubulars are intentional.
  const layers = [...records].sort(
    (a, b) =>
      (b.outer_diameter_inch ?? b.bore_diameter_inch) -
      (a.outer_diameter_inch ?? a.bore_diameter_inch),
  );
  const radius = (value: number) => (value / diameter) * 91;
  return (
    <Card className="overflow-hidden">
      <header className="p-4">
        <h2 className="font-semibold">Wellbore schematic</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          MD-based schematic · not a spatial trajectory
        </p>
      </header>
      {records.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          Add an interval to display its physical geometry.
        </p>
      ) : (
        <svg
          role="img"
          aria-label="Physical wellbore intervals at measured depths"
          viewBox="0 0 300 385"
          className="mx-auto h-auto max-h-[430px] w-full"
        >
          <DepthGrid max={max} />
          <line
            x1="167"
            x2="167"
            y1="20"
            y2="350"
            className="stroke-muted-foreground"
            strokeDasharray="3 4"
            opacity=".35"
          />
          {layers.map((row) => {
            const outer = radius(
              row.outer_diameter_inch ?? row.bore_diameter_inch,
            );
            const inner = radius(row.bore_diameter_inch);
            const y = depthY(row.top_md_m, max);
            const height = depthY(row.bottom_md_m, max) - y;
            const color =
              row.id === selected?.id
                ? "fill-primary stroke-primary"
                : "fill-muted-foreground stroke-muted-foreground";
            return (
              <g key={row.id} className={color}>
                <title>{`${row.section_type}: ${row.top_md_m}–${row.bottom_md_m} m`}</title>
                {row.outer_diameter_inch !== null ? (
                  <>
                    <rect
                      x={167 - outer}
                      y={y}
                      width={outer - inner}
                      height={height}
                      fillOpacity=".4"
                      strokeWidth="1"
                    />
                    <rect
                      x={167 + inner}
                      y={y}
                      width={outer - inner}
                      height={height}
                      fillOpacity=".4"
                      strokeWidth="1"
                    />
                  </>
                ) : (
                  <rect
                    x={167 - outer}
                    y={y}
                    width={outer * 2}
                    height={height}
                    fillOpacity=".06"
                    strokeDasharray="5 3"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            );
          })}
        </svg>
      )}
      {selected && (
        <Details
          title={`${selected.section_type === "open-hole" ? "Open hole" : selected.section_type} · Selected interval`}
          fields={[
            ["Top MD (m)", formatValue(selected.top_md_m)],
            ["Bottom MD (m)", formatValue(selected.bottom_md_m)],
            [
              "Outside diameter (in)",
              formatValue(selected.outer_diameter_inch),
            ],
            ["Bore diameter (in)", formatValue(selected.bore_diameter_inch)],
            [
              "Linear weight (lb/ft)",
              formatValue(selected.linear_weight_lb_ft),
            ],
            ["Grade", formatValue(selected.grade)],
          ]}
        />
      )}
    </Card>
  );
}

export function ProgramPreview({
  records,
  selected,
}: {
  records: WellboreGeometryProgramSectionSelect[];
  selected?: WellboreGeometryProgramSectionSelect;
}) {
  const max = records.reduce(
    (value, row) => Math.max(value, row.planned_section_td_m),
    0,
  );
  const diameter = records.reduce(
    (value, row) => Math.max(value, row.planned_hole_diameter_inch),
    1,
  );
  return (
    <Card className="overflow-hidden">
      <header className="p-4">
        <h2 className="font-semibold">Planned profile</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Termination depths only · top MD is not inferred
        </p>
      </header>
      {records.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          Add a planned section to display its end depth.
        </p>
      ) : (
        <svg
          role="img"
          aria-label="Planned hole and casing sizes at section end depths"
          viewBox="0 0 300 385"
          className="mx-auto h-auto max-h-[430px] w-full"
        >
          <DepthGrid max={max} />
          {records.map((row) => {
            const width = (row.planned_hole_diameter_inch / diameter) * 180;
            const y = depthY(row.planned_section_td_m, max);
            const casingWidth =
              row.planned_casing_od_inch === null
                ? null
                : (row.planned_casing_od_inch / diameter) * 180;
            return (
              <g
                key={row.id}
                className={cn(
                  "stroke-muted-foreground fill-muted",
                  row.id === selected?.id && "stroke-primary fill-accent",
                )}
              >
                <title>{`${row.planned_hole_diameter_inch} in hole at ${row.planned_section_td_m} m`}</title>
                <rect
                  x={167 - width / 2}
                  y={y - 4}
                  width={width}
                  height="8"
                  rx="2"
                />
                {casingWidth !== null && (
                  <path
                    d={`M${167 - casingWidth / 2} ${y - 7}v14 M${167 + casingWidth / 2} ${y - 7}v14`}
                    className="stroke-primary"
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}
        </svg>
      )}
      {selected && (
        <Details
          title="Selected planned section"
          fields={[
            [
              "Hole diameter (in)",
              formatValue(selected.planned_hole_diameter_inch),
            ],
            [
              "Casing OD (in)",
              selected.planned_casing_od_inch === null
                ? "Unspecified"
                : formatValue(selected.planned_casing_od_inch),
            ],
            ["Section TD (m)", formatValue(selected.planned_section_td_m)],
          ]}
        />
      )}
    </Card>
  );
}

export function SurveyPreview({
  records,
  selected,
}: {
  records: WellboreSurveyStationSelect[];
  selected?: WellboreSurveyStationSelect;
}) {
  const max = records.reduce((value, row) => Math.max(value, row.md_m), 0);
  const x = (degrees: number) => 65 + (degrees / 180) * 213;
  return (
    <Card className="overflow-hidden">
      <header className="p-4">
        <h2 className="font-semibold">Inclination profile</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Measured inputs · TVD and trajectory are not calculated
        </p>
      </header>
      {records.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          Add survey stations to display inclination by MD.
        </p>
      ) : (
        <svg
          role="img"
          aria-label="Inclination plotted against measured depth"
          viewBox="0 0 300 385"
          className="mx-auto h-auto max-h-[430px] w-full"
        >
          <DepthGrid max={max} />
          {[0, 45, 90, 135, 180].map((angle) => (
            <g key={angle} fontSize="10" className="fill-muted-foreground">
              <line
                x1={x(angle)}
                x2={x(angle)}
                y1="20"
                y2="350"
                className="stroke-border"
                strokeDasharray="3 3"
              />
              <text x={x(angle)} y="12" textAnchor="middle">
                {angle}°
              </text>
            </g>
          ))}
          <polyline
            points={records
              .map(
                (row) => `${x(row.inclination_deg)},${depthY(row.md_m, max)}`,
              )
              .join(" ")}
            fill="none"
            className="stroke-primary"
            strokeWidth="1.5"
          />
          {records.map((row) => (
            <circle
              key={row.id}
              cx={x(row.inclination_deg)}
              cy={depthY(row.md_m, max)}
              r={row.id === selected?.id ? 5 : 2.5}
              className={
                row.id === selected?.id
                  ? "fill-primary stroke-background"
                  : "fill-muted-foreground"
              }
            >
              <title>{`${row.md_m} m / ${row.inclination_deg}°`}</title>
            </circle>
          ))}
        </svg>
      )}
      {selected && (
        <Details
          title="Selected survey station"
          fields={[
            ["MD (m)", formatValue(selected.md_m)],
            ["Inclination (°)", formatValue(selected.inclination_deg)],
            ["Azimuth (°)", formatValue(selected.azimuth_deg)],
          ]}
        />
      )}
    </Card>
  );
}
