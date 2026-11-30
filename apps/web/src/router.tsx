import { createRootRoute, createRoute, createRouter, Link, useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { wellboreWellParamsSchema } from "validation";
import { AppShell } from "@/components/layout/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { WellboreWorkspace, type WorkspaceTab } from "@/features/wellbore/wellbore-workspace";

function WellPicker() {
  const [wellId, setWellId] = useState("");
  const [error, setError] = useState(false);
  const navigate = useNavigate();
  return <div className="mx-auto max-w-xl p-6">
    <Card className="space-y-4 p-6">
      <div><h1 className="text-xl font-semibold">Open a well</h1><p className="mt-2 text-sm text-muted-foreground">Enter the UUID of an existing well. Project and Well selection endpoints are not available yet.</p></div>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const parsed = wellboreWellParamsSchema.safeParse({ well_id: wellId.trim() });
        if (!parsed.success) { setError(true); return; }
        void navigate({ to: "/wells/$wellId/geometry", params: { wellId: parsed.data.well_id } });
      }}>
        <label htmlFor="well-id" className="text-sm font-medium">Well UUID</label>
        <Input id="well-id" value={wellId} onChange={(event) => { setWellId(event.target.value); setError(false); }} autoComplete="off" placeholder="Enter an existing well UUID" aria-invalid={error} aria-describedby={error ? "well-id-error" : undefined} />
        {error && <p id="well-id-error" role="alert" className="text-sm text-destructive">Enter a valid well UUID.</p>}
        <Button type="submit">Open wellbore workspace</Button>
      </form>
    </Card>
  </div>;
}

function WorkspaceRoute({ wellId, tab }: { wellId: string; tab: WorkspaceTab }) {
  const parsed = wellboreWellParamsSchema.safeParse({ well_id: wellId });
  if (!parsed.success) return <div className="space-y-3 p-6"><h1 className="font-semibold">Invalid well identifier</h1><Link to="/" className={buttonVariants({ variant: "outline" })}>Open another well</Link></div>;
  return <WellboreWorkspace key={wellId} wellId={wellId} tab={tab} />;
}

const rootRoute = createRootRoute({ component: AppShell, notFoundComponent: () => <div className="space-y-3 p-6"><h1 className="font-semibold">Page not found</h1><Link to="/" className={buttonVariants({ variant: "outline" })}>Back to wells</Link></div> });
const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: WellPicker });
const actualRoute = createRoute({ getParentRoute: () => rootRoute, path: "/wells/$wellId/geometry", component: ActualPage });
const programRoute = createRoute({ getParentRoute: () => rootRoute, path: "/wells/$wellId/geometry/program", component: ProgramPage });
const surveyRoute = createRoute({ getParentRoute: () => rootRoute, path: "/wells/$wellId/survey", component: SurveyPage });

function ActualPage(): ReactElement {
  const { wellId } = actualRoute.useParams();
  return <WorkspaceRoute wellId={wellId} tab="actual" />;
}
function ProgramPage(): ReactElement {
  const { wellId } = programRoute.useParams();
  return <WorkspaceRoute wellId={wellId} tab="program" />;
}
function SurveyPage(): ReactElement {
  const { wellId } = surveyRoute.useParams();
  return <WorkspaceRoute wellId={wellId} tab="survey" />;
}

export const router = createRouter({ routeTree: rootRoute.addChildren([homeRoute, actualRoute, programRoute, surveyRoute]) });
declare module "@tanstack/react-router" {
  interface Register { router: typeof router }
}
