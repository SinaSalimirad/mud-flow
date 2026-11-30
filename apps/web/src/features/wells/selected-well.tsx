import { useQuery } from "@tanstack/react-query";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { type WellSummary, wellSummarySchema } from "validation";
import { projectApi } from "@/features/projects/projects.api";
import { wellApi } from "./wells.api";

const storageKey = "mudflow-selected-well";
type SelectionStatus = "empty" | "checking" | "ready" | "error" | "archived";
const SelectedWellContext = createContext<{
  well: WellSummary | null;
  status: SelectionStatus;
  error: Error | null;
  selectedProjectId: string | undefined;
  selectWell: (well: WellSummary) => void;
  clearWell: (wellId?: string) => void;
  retry: () => void;
} | null>(null);

function readSelection(): WellSummary | null {
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (!saved) return null;
    const result = wellSummarySchema.safeParse(JSON.parse(saved));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function storeSelection(well: WellSummary | null) {
  try {
    if (well) sessionStorage.setItem(storageKey, JSON.stringify(well));
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Selection still works in memory when browser storage is disabled.
  }
}

export function SelectedWellProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState(readSelection);
  const detail = useQuery({
    ...wellApi.detail(selection?.id ?? ""),
    enabled: !!selection,
    staleTime: 0,
    refetchOnWindowFocus: "always",
    refetchInterval: 30_000,
  });
  const projectId = detail.data?.project_id;
  const project = useQuery({
    ...projectApi.detail(projectId ?? ""),
    enabled: !!selection && !!projectId,
    staleTime: 0,
    refetchOnWindowFocus: "always",
    refetchInterval: 30_000,
  });
  const archived = !!selection && (
    detail.data?.archived_at != null || project.data?.archived_at != null
  );
  const error = selection ? detail.error ?? project.error : null;
  const verified = !!selection && !!detail.data && !!project.data && !error && !archived &&
    detail.isFetchedAfterMount && project.isFetchedAfterMount &&
    detail.data.id === selection.id && project.data.id === detail.data.project_id;
  let status: SelectionStatus = "empty";
  if (selection) {
    if (archived) status = "archived";
    else if (error) status = "error";
    else status = verified ? "ready" : "checking";
  }

  const clearWell = useCallback((wellId?: string) => {
    setSelection((current) => {
      if (wellId && current?.id !== wellId) return current;
      return null;
    });
  }, []);

  // An archived parent invalidates a persisted selection, not just its visible label.
  useEffect(() => {
    if (archived && selection) clearWell(selection.id);
  }, [archived, selection, clearWell]);

  useEffect(() => {
    storeSelection(selection);
  }, [selection]);

  const well = verified && detail.data && project.data
    ? { id: detail.data.id, name: detail.data.name, project_name: project.data.name }
    : null;

  return (
    <SelectedWellContext value={{
      well,
      status,
      error,
      selectedProjectId: projectId,
      selectWell: setSelection,
      clearWell,
      retry: () => {
        if (selection) void detail.refetch();
        if (projectId) void project.refetch();
      },
    }}>
      {children}
    </SelectedWellContext>
  );
}

export function useSelectedWell() {
  const selection = useContext(SelectedWellContext);
  if (!selection) throw new Error("SelectedWellProvider is missing.");
  return selection;
}
