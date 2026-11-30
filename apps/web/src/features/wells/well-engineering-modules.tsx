import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, Compass, Database, Droplets, FileText, Gauge, Layers, Lock, Waves } from "lucide-react";
import type { WellSummary } from "validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSelectedWell } from "./selected-well";

const futureModules = [
  { name: "Daily Mud Reports", description: "Operational reporting", icon: FileText },
];

export function WellEngineeringModules({ well, unavailable }: { well: WellSummary; unavailable: boolean }) {
  const { selectWell } = useSelectedWell();
  const navigate = useNavigate();

  function openWorkspace() {
    selectWell(well);
    void navigate({ to: "/wellbore/geometry" });
  }

  return (
    <section aria-labelledby="engineering-heading" className="space-y-3">
      <h2 id="engineering-heading" className="font-semibold">Engineering workspace</h2>
      {unavailable && <p className="text-sm text-muted-foreground">Restore the well and its project before opening an active engineering workspace. Engineering configuration and mud sample history remain readable.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Card className="space-y-3 p-4">
          <Compass className="size-6 text-primary" />
          <div><h3 className="font-medium">Wellbore</h3><p className="text-sm text-muted-foreground">Geometry, planned sections and survey.</p></div>
          <Button variant="outline" disabled={unavailable} onClick={openWorkspace}>Open workspace <ArrowUpRight /></Button>
        </Card>
        <Card className="space-y-3 p-4">
          <Layers className="size-6 text-primary" />
          <div><h3 className="font-medium">Drill String & BHA</h3><p className="text-sm text-muted-foreground">Configuration history, volumes and assembly preview.</p></div>
          <Link to="/wells/$wellId/drill-string" params={{ wellId: well.id }} className={buttonVariants({ variant: "outline" })}>{unavailable ? "View history" : "Open configurations"} <ArrowUpRight /></Link>
        </Card>
        <Card className="space-y-3 p-4">
          <Waves className="size-6 text-primary" />
          <div><h3 className="font-medium">Mud Pumps</h3><p className="text-sm text-muted-foreground">Equipment, operating conditions and circulation output.</p></div>
          <Link to="/wells/$wellId/pumps" params={{ wellId: well.id }} className={buttonVariants({ variant: "outline" })}>{unavailable ? "View history" : "Open configurations"} <ArrowUpRight /></Link>
        </Card>
        <Card className="space-y-3 p-4">
          <Database className="size-6 text-primary" />
          <div><h3 className="font-medium">Solids Control</h3><p className="text-sm text-muted-foreground">Equipment, screen designations and operating hours.</p></div>
          <Link to="/wells/$wellId/solids-control" params={{ wellId: well.id }} className={buttonVariants({ variant: "outline" })}>{unavailable ? "View history" : "Open configurations"} <ArrowUpRight /></Link>
        </Card>
        <Card className="space-y-3 p-4">
          <Droplets className="size-6 text-primary" />
          <div><h3 className="font-medium">Mud Pits</h3><p className="text-sm text-muted-foreground">Surface capacity, fluid volume and pit inventory.</p></div>
          <Link to="/wells/$wellId/mud-pits" params={{ wellId: well.id }} className={buttonVariants({ variant: "outline" })}>{unavailable ? "View history" : "Open configurations"} <ArrowUpRight /></Link>
        </Card>
        <Card className="space-y-3 p-4">
          <Droplets className="size-6 text-primary" />
          <div><h3 className="font-medium">Mud Properties</h3><p className="text-sm text-muted-foreground">Dated laboratory samples, rheology, filtration and chemistry.</p></div>
          <Link to="/wells/$wellId/mud-properties" params={{ wellId: well.id }} className={buttonVariants({ variant: "outline" })}>{unavailable ? "View history" : "Open samples"} <ArrowUpRight /></Link>
        </Card>
        <Card className="space-y-3 p-4">
          <Database className="size-6 text-primary" />
          <div><h3 className="font-medium">Product &amp; Inventory</h3><p className="text-sm text-muted-foreground">Chemical stock and monthly, section and cumulative consumption.</p></div>
          <Link to="/wells/$wellId/inventory" params={{ wellId: well.id }} className={buttonVariants({ variant: "outline" })}>{unavailable ? "View history" : "Open inventory"} <ArrowUpRight /></Link>
        </Card>
        <Card className="space-y-3 p-4">
          <Gauge className="size-6 text-primary" />
          <div><h3 className="font-medium">Hydraulics</h3><p className="text-sm text-muted-foreground">Unsaved circulation preview with current geometry and selected revisions.</p></div>
          <Link to="/wells/$wellId/hydraulics" params={{ wellId: well.id }} className={buttonVariants({ variant: "outline" })}>Open preview <ArrowUpRight /></Link>
        </Card>
        {futureModules.map(({ name, description, icon: Icon }) => (
          <Card key={name} className="space-y-3 p-4">
            <div className="flex items-center justify-between"><Icon className="size-6 text-muted-foreground" /><Lock className="size-4 text-muted-foreground" /></div>
            <div><h3 className="font-medium">{name}</h3><p className="text-sm text-muted-foreground">{description}</p></div>
            <p className="text-xs text-muted-foreground">Coming later</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
