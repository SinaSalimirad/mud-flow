import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Compass, Layers } from "lucide-react";
import { useState } from "react";
import type { WellSummary } from "validation";
import { Card } from "@/components/ui/card";
import { useSelectedWell } from "@/features/wells/selected-well";
import { wellsQuery } from "@/features/wells/wells.api";
import { ProjectPagination, ProjectQueryError } from "./project-ui";

export function ProjectWells({
  projectId,
  archived,
}: {
  projectId: string;
  archived: boolean;
}) {
  const [page, setPage] = useState(1);
  const wells = useQuery({
    ...wellsQuery(page, projectId),
    enabled: !archived,
  });
  const { selectWell } = useSelectedWell();
  const navigate = useNavigate();

  function openWell(well: WellSummary) {
    selectWell(well);
    void navigate({ to: "/wellbore/geometry" });
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b p-4">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-semibold">
            <Layers className="size-4 text-primary" /> Associated wells
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Open an available well to work with its geometry and directional
            survey.
          </p>
        </div>
        {!archived && wells.data && !wells.error && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {wells.data.data.length} shown
          </span>
        )}
      </div>
      {archived ? (
        <div className="space-y-2 p-6 text-sm">
          <p className="font-medium">Project archived</p>
          <p className="text-muted-foreground">
            Well records are preserved. The current well selection API lists
            only available wells in available projects. Restore the project to
            reopen its available wells.
          </p>
        </div>
      ) : (
        <>
          {wells.isPending && (
            <div
              role="status"
              aria-label="Loading wells"
              className="space-y-3 p-4"
            >
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-12 animate-pulse rounded-md bg-muted"
                />
              ))}
            </div>
          )}
          {wells.error && (
            <div className="p-4">
              <ProjectQueryError
                error={wells.error}
                retry={() => {
                  void wells.refetch();
                }}
              />
            </div>
          )}
          {wells.data && !wells.error && (
            <>
              {wells.data.data.length === 0 && (
                <div className="space-y-2 p-6 text-center">
                  <Layers className="mx-auto size-6 text-muted-foreground" />
                  <p className="text-sm font-medium">No available wells</p>
                  <p className="text-xs text-muted-foreground">
                    Archived wells are excluded from workspace selection.
                  </p>
                </div>
              )}
              <ul className="divide-y">
                {wells.data.data.map((well) => (
                  <li key={well.id}>
                    <button
                      type="button"
                      onClick={() => openWell(well)}
                      className="flex w-full items-center gap-3 p-4 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <Compass
                        className="size-5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-medium">
                          {well.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          Well engineering workspace
                        </span>
                      </span>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        Wellbore
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                    </button>
                  </li>
                ))}
              </ul>
              <ProjectPagination
                page={page}
                hasNext={wells.data.meta.has_next}
                pending={wells.isFetching}
                onChange={setPage}
              />
            </>
          )}
        </>
      )}
    </Card>
  );
}
