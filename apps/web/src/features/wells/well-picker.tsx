import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import type { WellSummary } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSelectedWell } from "./selected-well";
import { wellsQuery } from "./wells.api";

export function WellPicker() {
  const [page, setPage] = useState(1);
  const wells = useQuery(wellsQuery(page));
  const { selectWell } = useSelectedWell();
  const navigate = useNavigate();

  function openWell(well: WellSummary) {
    selectWell(well);
    void navigate({ to: "/wellbore/geometry" });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">Wells</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose a well to open its wellbore workspace.
        </p>
      </header>
      {wells.isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading wells…
        </p>
      )}
      {wells.error && (
        <Card className="space-y-3 p-6">
          <p role="alert" className="text-sm text-destructive">
            Could not load wells: {wells.error.message}
          </p>
          <Button
            variant="outline"
            onClick={() => {
              void wells.refetch();
            }}
          >
            Retry
          </Button>
        </Card>
      )}
      {wells.data && (
        <>
          {wells.data.data.length === 0 && (
            <Card className="p-6 text-sm text-muted-foreground">
              No wells found.
            </Card>
          )}
          <ul className="space-y-3">
            {wells.data.data.map((well) => (
              <li key={well.id}>
                <button
                  type="button"
                  onClick={() => openWell(well)}
                  className="flex w-full items-center justify-between rounded-xl border bg-card p-5 text-left text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <span>
                    <span className="block font-semibold">{well.name}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {well.project_name}
                    </span>
                  </span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          disabled={page === 1 || wells.isFetching}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">Page {page}</span>
        <Button
          variant="outline"
          disabled={!wells.data?.meta.has_next || wells.isFetching}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
