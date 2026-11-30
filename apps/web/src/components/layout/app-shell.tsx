import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Compass,
  Database,
  Droplets,
  FileText,
  FolderOpen,
  Gauge,
  Layers,
  Moon,
  PanelLeft,
  Settings,
  Sun,
  Waves,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { WellSelector } from "@/features/wells/well-selector";
import { cn } from "@/lib/utils";

const futureModules = [
  { label: "Settings", icon: Settings },
];

function initialDark() {
  const saved = localStorage.getItem("mudflow-theme");
  return (
    saved === "dark" ||
    (saved !== "light" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches)
  );
}

export function AppShell() {
  const inWellbore = useRouterState({ select: (state) => state.location.pathname.startsWith("/wellbore/") });
  const inDrillString = useRouterState({ select: (state) => state.location.pathname === "/drill-string" || /^\/wells\/[^/]+\/drill-string\/?$/.test(state.location.pathname) });
  const inPumps = useRouterState({ select: (state) => state.location.pathname === "/pumps" || /^\/wells\/[^/]+\/pumps\/?$/.test(state.location.pathname) });
  const inSolidsControl = useRouterState({ select: (state) => state.location.pathname === "/solids-control" || /^\/wells\/[^/]+\/solids-control\/?$/.test(state.location.pathname) });
  const inMudPits = useRouterState({ select: (state) => state.location.pathname === "/mud-pits" || /^\/wells\/[^/]+\/mud-pits\/?$/.test(state.location.pathname) });
  const inMudProperties = useRouterState({ select: (state) => state.location.pathname === "/mud-properties" || /^\/wells\/[^/]+\/mud-properties\/?$/.test(state.location.pathname) });
  const inInventory = useRouterState({ select: (state) => state.location.pathname === "/inventory" || /^\/wells\/[^/]+\/inventory\/?$/.test(state.location.pathname) });
  const inHydraulics = useRouterState({ select: (state) => state.location.pathname === "/hydraulics" || /^\/wells\/[^/]+\/hydraulics\/?$/.test(state.location.pathname) });
  const inDailyReports = useRouterState({ select: (state) => state.location.pathname === "/daily-reports" || /^\/wells\/[^/]+\/daily-reports\/?$/.test(state.location.pathname) });
  const [dark, setDark] = useState(initialDark);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("mudflow-theme", dark ? "dark" : "light");
  }, [dark]);
  return (
    <div className="min-h-screen md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <aside
        className={cn(
          "border-r bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:flex md:h-screen md:flex-col",
          sidebarOpen ? "block" : "hidden",
        )}
      >
        <Link
          to="/"
          className="flex items-center gap-3 border-b border-sidebar-border p-5"
          onClick={() => setSidebarOpen(false)}
        >
          <span className="grid size-9 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Droplets className="size-5" />
          </span>
          <div>
            <p className="font-semibold">MudFlow</p>
            <p className="text-xs text-muted-foreground">
              Engineering workspace
            </p>
          </div>
        </Link>
        <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto space-y-1 p-3">
          <p className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>
          <Link
            to="/projects"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start")}
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
            onClick={() => setSidebarOpen(false)}
          >
            <FolderOpen />
            Projects
          </Link>
          <Link
            to="/wells"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start")}
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
            onClick={() => setSidebarOpen(false)}
          >
            <Layers />
            Wells
          </Link>
          <Link
            to="/wellbore/geometry"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "w-full justify-start",
              inWellbore && "bg-sidebar-accent text-sidebar-accent-foreground",
            )}
            onClick={() => setSidebarOpen(false)}
          >
            <Compass />
            Wellbore
          </Link>
          <Link
            to="/drill-string"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inDrillString && "bg-sidebar-accent text-sidebar-accent-foreground")}
            onClick={() => setSidebarOpen(false)}
          >
            <Layers />
            Drill string & BHA
          </Link>
          <Link
            to="/pumps"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inPumps && "bg-sidebar-accent text-sidebar-accent-foreground")}
            onClick={() => setSidebarOpen(false)}
          >
            <Waves />
            Mud Pumps
          </Link>
          <Link
            to="/solids-control"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inSolidsControl && "bg-sidebar-accent text-sidebar-accent-foreground")}
            onClick={() => setSidebarOpen(false)}
          >
            <Database />
            Solids Control
          </Link>
          <Link
            to="/mud-pits"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inMudPits && "bg-sidebar-accent text-sidebar-accent-foreground")}
            onClick={() => setSidebarOpen(false)}
          >
            <Droplets />
            Mud Pits
          </Link>
          <Link
            to="/mud-properties"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inMudProperties && "bg-sidebar-accent text-sidebar-accent-foreground")}
            onClick={() => setSidebarOpen(false)}
          >
            <Droplets />
            Mud Properties
          </Link>
          <Link
            to="/inventory"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inInventory && "bg-sidebar-accent text-sidebar-accent-foreground")}
            onClick={() => setSidebarOpen(false)}
          >
            <Database />
            Product &amp; Inventory
          </Link>
          <Link to="/hydraulics" className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inHydraulics && "bg-sidebar-accent text-sidebar-accent-foreground")} onClick={() => setSidebarOpen(false)}>
            <Gauge /> Hydraulics
          </Link>
          <Link to="/daily-reports" className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start", inDailyReports && "bg-sidebar-accent text-sidebar-accent-foreground")} onClick={() => setSidebarOpen(false)}>
            <FileText /> Daily Mud Reports
          </Link>
          <p className="px-3 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Coming later
          </p>
          {futureModules.map(({ label, icon: Icon }) => (
            <div
              key={label}
              className="flex h-9 items-center gap-2 px-3 text-sm text-muted-foreground"
              aria-disabled="true"
            >
              <Icon className="size-4" />
              {label}
            </div>
          ))}
        </nav>
        <p className="mt-auto border-t border-sidebar-border p-4 text-xs text-muted-foreground">
          Development only · Access control not enabled
        </p>
      </aside>
      <main className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background px-4 md:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <PanelLeft />
          </Button>
          <span className="hidden text-sm font-medium sm:inline">Engineering workspace</span>
          <div className="ml-auto min-w-0">
            <WellSelector />
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDark(!dark)}
            aria-label={dark ? "Use light theme" : "Use dark theme"}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </header>
        <Outlet />
      </main>
      <Toaster theme={dark ? "dark" : "light"} position="bottom-right" />
    </div>
  );
}
