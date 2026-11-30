import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight, PanelRight } from "lucide-react";
import { useState } from "react";
import type {
  WellboreGeometryIntervalSelect,
  WellboreGeometryProgramSectionSelect,
  WellboreSurveyStationSelect,
} from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { drillStringKeys } from "@/features/drill-string/drill-string.api";
import { cn } from "@/lib/utils";
import { GeometryEditor } from "./geometry-editor";
import { ProgramEditor } from "./program-editor";
import { ResourcePanel } from "./resource-panel";
import { SurveyEditor } from "./survey-editor";
import {
  intervalApi,
  programApi,
  surveyApi,
  wellboreKeys,
} from "./wellbore.api";
import {
  ActualPreview,
  formatValue,
  ProgramPreview,
  SurveyPreview,
} from "./wellbore-preview";

const tabs = [
  { label: "Actual geometry", value: "actual", to: "/wellbore/geometry" },
  { label: "Geometry program", value: "program", to: "/wellbore/program" },
  { label: "Survey stations", value: "survey", to: "/wellbore/survey" },
] as const;
export type WorkspaceTab = (typeof tabs)[number]["value"];

const intervalColumns: ColumnDef<WellboreGeometryIntervalSelect>[] = [
  {
    accessorKey: "section_type",
    header: "Type",
    cell: ({ row }) => (
      <span className="capitalize">
        {row.original.section_type.replace("-", " ")}
      </span>
    ),
  },
  { accessorKey: "top_md_m", header: "Top MD (m)" },
  { accessorKey: "bottom_md_m", header: "Bottom MD (m)" },
  {
    accessorKey: "outer_diameter_inch",
    header: "OD (in)",
    cell: ({ row }) => formatValue(row.original.outer_diameter_inch),
  },
  { accessorKey: "bore_diameter_inch", header: "Bore (in)" },
  {
    accessorKey: "linear_weight_lb_ft",
    header: "Weight (lb/ft)",
    cell: ({ row }) => formatValue(row.original.linear_weight_lb_ft),
  },
  {
    accessorKey: "grade",
    header: "Grade",
    cell: ({ row }) => formatValue(row.original.grade),
  },
];
const programColumns: ColumnDef<WellboreGeometryProgramSectionSelect>[] = [
  { accessorKey: "planned_hole_diameter_inch", header: "Hole diameter (in)" },
  {
    accessorKey: "planned_casing_od_inch",
    header: "Casing OD (in)",
    cell: ({ row }) => formatValue(row.original.planned_casing_od_inch),
  },
  { accessorKey: "planned_section_td_m", header: "Section TD (m)" },
];
const surveyColumns: ColumnDef<WellboreSurveyStationSelect>[] = [
  { accessorKey: "md_m", header: "MD (m)" },
  { accessorKey: "inclination_deg", header: "Inclination (°)" },
  { accessorKey: "azimuth_deg", header: "Azimuth (°)" },
];

function Metric({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: string;
  unit?: string;
  note: string;
}) {
  return (
    <Card className="space-y-1 p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">
        {value}{" "}
        {unit && (
          <span className="text-sm font-normal text-muted-foreground">
            {unit}
          </span>
        )}
      </p>
      <p className="text-xs text-muted-foreground">{note}</p>
    </Card>
  );
}

export function WellboreWorkspace({
  wellId,
  wellName,
  tab,
}: {
  wellId: string;
  wellName: string;
  tab: WorkspaceTab;
}) {
  const client = useQueryClient();
  const [showPreview, setShowPreview] = useState(true);
  const actual = useQuery(intervalApi.list(wellId));
  const program = useQuery(programApi.list(wellId));
  const survey = useQuery(surveyApi.list(wellId));
  const actualMax = actual.data?.reduce(
    (max, row) => Math.max(max, row.bottom_md_m),
    0,
  );
  const programMax = program.data?.reduce(
    (max, row) => Math.max(max, row.planned_section_td_m),
    0,
  );
  const metric = (
    pending: boolean,
    error: Error | null,
    value: number | undefined,
  ) => (pending ? "…" : error ? "Unavailable" : formatValue(value));
  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/wells" className="hover:text-foreground">
          Wells
        </Link>
        <ChevronRight className="size-3" />
        <Link to="/wells/$wellId" params={{ wellId }} className="hover:text-foreground">{wellName}</Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">Wellbore</span>
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Wellbore workspace
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage physical geometry, planned sections and measured directional
            data.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowPreview(!showPreview)}
          aria-pressed={showPreview}
        >
          <PanelRight />
          {showPreview ? "Hide preview" : "Show preview"}
        </Button>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric
          label="Max. recorded MD"
          value={metric(
            actual.isPending,
            actual.error,
            actual.data?.length ? actualMax : undefined,
          )}
          unit="m"
          note="Actual geometry"
        />
        <Metric
          label="Planned TD"
          value={metric(
            program.isPending,
            program.error,
            program.data?.length ? programMax : undefined,
          )}
          unit="m"
          note="Maximum planned section end depth"
        />
        <Metric
          label="Survey stations"
          value={metric(survey.isPending, survey.error, survey.data?.length)}
          note="Measured trajectory inputs"
        />
      </div>
      <nav
        aria-label="Wellbore resources"
        className="flex flex-wrap gap-1 rounded-lg border bg-muted/50 p-1"
      >
        {tabs.map((item) => (
          <Link
            key={item.value}
            to={item.to}
            aria-current={tab === item.value ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground",
              tab === item.value && "bg-background text-foreground shadow-sm",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {tab === "actual" && (
        <ResourcePanel
          key={`${wellId}:actual`}
          title="Geometry intervals"
          description="Actual physical intervals, ordered by measured depth."
          singular="Interval"
          rows={actual.data ?? []}
          columns={intervalColumns}
          pending={actual.isPending}
          fetching={actual.isFetching}
          error={actual.error}
          retry={() => {
            void actual.refetch();
          }}
          queryKey={wellboreKeys.intervals(wellId)}
          getRecord={(id) => intervalApi.get(wellId, id)}
          remove={async (id) => {
            await intervalApi.remove(wellId, id);
            await client.invalidateQueries({ queryKey: drillStringKeys.annularScope(wellId) });
          }}
          label={(row) => `${row.section_type} at ${row.bottom_md_m} m`}
          editor={(record, close) => (
            <GeometryEditor wellId={wellId} record={record} onClose={close} />
          )}
          preview={(records, selected) => (
            <ActualPreview records={records} selected={selected} />
          )}
          showPreview={showPreview}
        />
      )}
      {tab === "program" && (
        <ResourcePanel
          key={`${wellId}:program`}
          title="Geometry program"
          description="Independent planned hole and casing sections."
          singular="Section"
          rows={program.data ?? []}
          columns={programColumns}
          pending={program.isPending}
          fetching={program.isFetching}
          error={program.error}
          retry={() => {
            void program.refetch();
          }}
          queryKey={wellboreKeys.program(wellId)}
          getRecord={(id) => programApi.get(wellId, id)}
          remove={(id) => programApi.remove(wellId, id)}
          label={(row) => `section at ${row.planned_section_td_m} m`}
          editor={(record, close) => (
            <ProgramEditor wellId={wellId} record={record} onClose={close} />
          )}
          preview={(records, selected) => (
            <ProgramPreview records={records} selected={selected} />
          )}
          showPreview={showPreview}
        />
      )}
      {tab === "survey" && (
        <ResourcePanel
          key={`${wellId}:survey`}
          title="Survey stations"
          description="Measured depth, inclination and azimuth in MD order."
          singular="Station"
          rows={survey.data ?? []}
          columns={surveyColumns}
          pending={survey.isPending}
          fetching={survey.isFetching}
          error={survey.error}
          retry={() => {
            void survey.refetch();
          }}
          queryKey={wellboreKeys.survey(wellId)}
          getRecord={(id) => surveyApi.get(wellId, id)}
          remove={(id) => surveyApi.remove(wellId, id)}
          label={(row) => `station at ${row.md_m} m`}
          editor={(record, close) => (
            <SurveyEditor wellId={wellId} record={record} onClose={close} />
          )}
          preview={(records, selected) => (
            <SurveyPreview records={records} selected={selected} />
          )}
          showPreview={showPreview}
        />
      )}
      <p className="text-xs text-muted-foreground">
        Display pagination is client-side because the current API returns
        complete lists. Engineering computations are not part of this workspace.
      </p>
    </div>
  );
}
