import { Card } from "@/components/ui/card";
import type { DrillString, DrillStringCalculation } from "validation";
import { displayNumber } from "./drill-string-results";

export function AssemblyPreview({ snapshot, calculation }: { snapshot: DrillString; calculation?: DrillStringCalculation }) {
  // Equal-height schematic rows deliberately avoid implying actual depth or diameter scale.
  return (
    <Card className="space-y-3 p-4">
      <h2 className="font-semibold">Assembly preview</h2>
      <p className="text-xs text-muted-foreground">Surface to bottom · schematic, not to scale</p>
      <div className="max-h-[650px] overflow-y-auto">
        <div className="text-xs text-muted-foreground">Surface</div>
        {snapshot.components.map((component, index) => {
          const result = calculation?.components[index];
          const modeled = component.geometry_mode === "uniform-tubular";
          const solid = modeled && component.inner_diameter_inch === 0;
          return (
            <div key={index} className="flex items-center gap-3">
              <div className="flex w-20 shrink-0 justify-center" aria-hidden="true">
                <svg viewBox="0 0 80 62" className="h-16 w-20">
                  {component.tool_type === "bit" ? <path d="M27 0H53V39L63 49L53 61H27L17 49L27 39Z" className="fill-primary/35 stroke-primary" /> :
                    <rect x={component.is_bha ? 21 : 28} y="0" width={component.is_bha ? 38 : 24} height="62" rx="2" className={modeled ? "fill-primary/25 stroke-primary" : "fill-muted stroke-muted-foreground"} strokeDasharray={modeled ? undefined : "3 3"} />}
                  {modeled && !solid && <rect x="36" y="1" width="8" height="60" className="fill-background" />}
                </svg>
              </div>
              <div className="min-w-0 flex-1 border-b py-2 text-xs">
                <p className="break-words font-medium">{index + 1}. {component.name}</p>
                <p className="text-muted-foreground">{displayNumber(result?.length_m ?? component.length_m)} m · OD {displayNumber(component.outer_diameter_inch, 6)} in</p>
                <p className="text-muted-foreground">{component.is_bha ? "BHA · " : ""}{modeled ? "Uniform model" : "Unmodeled"}</p>
              </div>
            </div>
          );
        })}
        <div className="text-xs text-muted-foreground">Bottom · {displayNumber(calculation?.total_length_m)} m</div>
      </div>
    </Card>
  );
}

export function ComponentTable({ snapshot, calculation }: { snapshot: DrillString; calculation?: DrillStringCalculation }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b p-4"><h2 className="font-semibold">String components</h2><p className="text-xs text-muted-foreground">Surface-to-bottom order · volumes in bbl</p></div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>{["#", "Tool", "Length (m)", "OD (in)", "ID (in)", "Internal", "Steel", "Closed"].map((heading) => <th key={heading} scope="col" className="px-3 py-3 font-medium">{heading}</th>)}</tr>
          </thead>
          <tbody>{snapshot.components.map((component, index) => {
            const result = calculation?.components[index];
            return (
              <tr key={index} className="border-b last:border-0">
                <td className="p-3">{index + 1}</td><td className="p-3"><p className="font-medium">{component.name}</p><p className="text-xs text-muted-foreground">{component.tool_type}{component.is_bha ? " · BHA" : ""}{component.geometry_mode === "unmodeled" ? " · Unmodeled" : ""}</p></td>
                <td className="p-3 tabular-nums">{displayNumber(result?.length_m ?? component.length_m)}{component.length_mode === "remainder" && <p className="text-xs text-muted-foreground">Remainder</p>}</td>
                <td className="p-3 tabular-nums">{displayNumber(component.outer_diameter_inch, 6)}</td><td className="p-3 tabular-nums">{displayNumber(component.inner_diameter_inch, 6)}</td><td className="p-3 tabular-nums">{displayNumber(result?.internal_bbl)}</td><td className="p-3 tabular-nums">{displayNumber(result?.steel_bbl)}</td><td className="p-3 tabular-nums">{displayNumber(result?.closed_bbl)}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </Card>
  );
}
