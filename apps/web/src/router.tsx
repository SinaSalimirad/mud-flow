import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Navigate,
} from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { DrillStringPage } from "@/features/drill-string/drill-string-page";
import { ProjectDetails } from "@/features/projects/project-details";
import { DailyReportPage } from "@/features/daily-reports/daily-report-page";
import { HydraulicsPage } from "@/features/hydraulics/hydraulics-page";
import { InventoryPage } from "@/features/inventory/inventory-page";
import { MudPropertyPage } from "@/features/mud-properties/mud-property-page";
import { MudPitPage } from "@/features/mud-pits/mud-pit-page";
import { SolidsControlPage } from "@/features/solids-control/solids-control-page";
import { PumpPage } from "@/features/pumps/pump-page";
import { ProjectsPage } from "@/features/projects/projects-page";
import {
  WellboreWorkspace,
  type WorkspaceTab,
} from "@/features/wellbore/wellbore-workspace";
import {
  SelectedWellProvider,
  useSelectedWell,
} from "@/features/wells/selected-well";
import { WellDetails } from "@/features/wells/well-details";
import { WellsPage } from "@/features/wells/wells-page";
import { WellPicker } from "@/features/wells/well-picker";

function WorkspaceRoute({ tab }: { tab: WorkspaceTab }) {
  const { well, status, error, retry, clearWell } = useSelectedWell();
  if (status === "checking")
    return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
  if (status === "error")
    return (
      <div className="space-y-3 p-6">
        <p role="alert" className="text-sm text-destructive">{error?.message ?? "Unable to verify the selected well."}</p>
        <Button variant="outline" onClick={retry}>Retry verification</Button>
        <Button variant="outline" onClick={() => clearWell()}>Choose another well</Button>
      </div>
    );
  if (!well) return <Navigate to="/" replace />;
  return (
    <WellboreWorkspace
      key={well.id}
      wellId={well.id}
      wellName={well.name}
      tab={tab}
    />
  );
}

function RootLayout() {
  return (
    <SelectedWellProvider>
      <AppShell />
    </SelectedWellProvider>
  );
}

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: () => (
    <div className="space-y-3 p-6">
      <h1 className="font-semibold">Page not found</h1>
      <Link to="/" className={buttonVariants({ variant: "outline" })}>
        Back to wells
      </Link>
    </div>
  ),
});
const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: WellPicker,
});
const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/projects",
  component: ProjectsPage,
});
const projectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/projects/$projectId",
  component: function ProjectRoute() {
    const { projectId } = projectRoute.useParams();
    return <ProjectDetails projectId={projectId} />;
  },
});
const wellsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells",
  component: WellsPage,
});
const wellRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId",
  component: function WellRoute() {
    const { wellId } = wellRoute.useParams();
    return <WellDetails wellId={wellId} />;
  },
});
const drillStringRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/drill-string",
  component: function ActiveDrillStringRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <DrillStringPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalDrillStringRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/drill-string",
  component: function WellDrillStringRoute() {
    const { wellId } = historicalDrillStringRoute.useParams();
    return <DrillStringPage key={wellId} wellId={wellId} />;
  },
});
const pumpsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pumps",
  component: function ActivePumpsRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <PumpPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalPumpsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/pumps",
  component: function WellPumpsRoute() {
    const { wellId } = historicalPumpsRoute.useParams();
    return <PumpPage key={wellId} wellId={wellId} />;
  },
});
const solidsControlRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/solids-control",
  component: function ActiveSolidsControlRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <SolidsControlPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalSolidsControlRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/solids-control",
  component: function WellSolidsControlRoute() {
    const { wellId } = historicalSolidsControlRoute.useParams();
    return <SolidsControlPage key={wellId} wellId={wellId} />;
  },
});
const mudPitsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/mud-pits",
  component: function ActiveMudPitsRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <MudPitPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalMudPitsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/mud-pits",
  component: function WellMudPitsRoute() {
    const { wellId } = historicalMudPitsRoute.useParams();
    return <MudPitPage key={wellId} wellId={wellId} />;
  },
});
const mudPropertiesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/mud-properties",
  component: function ActiveMudPropertiesRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <MudPropertyPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalMudPropertiesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/mud-properties",
  component: function WellMudPropertiesRoute() {
    const { wellId } = historicalMudPropertiesRoute.useParams();
    return <MudPropertyPage key={wellId} wellId={wellId} />;
  },
});
const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/inventory",
  component: function ActiveInventoryRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <InventoryPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalInventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/inventory",
  component: function WellInventoryRoute() {
    const { wellId } = historicalInventoryRoute.useParams();
    return <InventoryPage key={wellId} wellId={wellId} />;
  },
});
const hydraulicsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hydraulics",
  component: function ActiveHydraulicsRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <HydraulicsPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalHydraulicsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/hydraulics",
  component: function WellHydraulicsRoute() {
    const { wellId } = historicalHydraulicsRoute.useParams();
    return <HydraulicsPage key={wellId} wellId={wellId} />;
  },
});
const dailyReportsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/daily-reports",
  component: function ActiveDailyReportsRoute() {
    const { well, status, error, retry } = useSelectedWell();
    if (status === "checking") return <p role="status" className="p-6 text-sm text-muted-foreground">Verifying selected well…</p>;
    if (well) return <DailyReportPage key={well.id} wellId={well.id} />;
    return <div className="space-y-3 p-6"><h1 className="font-semibold">Select a well</h1><p className="text-sm text-muted-foreground">Choose an available well in the header or open a well from the directory.</p>{error && <><p role="alert" className="text-sm text-destructive">{error.message}</p><Button variant="outline" onClick={retry}>Retry verification</Button></>}<Link to="/wells" className={buttonVariants({ variant: "outline" })}>Well directory</Link></div>;
  },
});
const historicalDailyReportsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId/daily-reports",
  component: function WellDailyReportsRoute() {
    const { wellId } = historicalDailyReportsRoute.useParams();
    return <DailyReportPage key={wellId} wellId={wellId} />;
  },
});
const actualRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wellbore/geometry",
  component: () => <WorkspaceRoute tab="actual" />,
});
const programRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wellbore/program",
  component: () => <WorkspaceRoute tab="program" />,
});
const surveyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wellbore/survey",
  component: () => <WorkspaceRoute tab="survey" />,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    homeRoute,
    projectsRoute,
    projectRoute,
    wellsRoute,
    wellRoute,
    drillStringRoute,
    historicalDrillStringRoute,
    pumpsRoute,
    historicalPumpsRoute,
    solidsControlRoute,
    historicalSolidsControlRoute,
    mudPitsRoute,
    historicalMudPitsRoute,
    mudPropertiesRoute,
    historicalMudPropertiesRoute,
    inventoryRoute,
    historicalInventoryRoute,
    hydraulicsRoute,
    historicalHydraulicsRoute,
    dailyReportsRoute,
    historicalDailyReportsRoute,
    actualRoute,
    programRoute,
    surveyRoute,
  ]),
});
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
