import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Navigate,
} from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { ProjectDetails } from "@/features/projects/project-details";
import { ProjectsPage } from "@/features/projects/projects-page";
import {
  WellboreWorkspace,
  type WorkspaceTab,
} from "@/features/wellbore/wellbore-workspace";
import {
  SelectedWellProvider,
  useSelectedWell,
} from "@/features/wells/selected-well";
import { WellPicker } from "@/features/wells/well-picker";

function WorkspaceRoute({ tab }: { tab: WorkspaceTab }) {
  const { well } = useSelectedWell();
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
