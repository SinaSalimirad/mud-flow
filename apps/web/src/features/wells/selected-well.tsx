import { createContext, type ReactNode, useContext, useState } from "react";
import { type WellSummary, wellSummarySchema } from "validation";

const storageKey = "mudflow-selected-well";
const SelectedWellContext = createContext<{
  well: WellSummary | null;
  selectWell: (well: WellSummary) => void;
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

export function SelectedWellProvider({ children }: { children: ReactNode }) {
  const [well, setWell] = useState(readSelection);
  function selectWell(selected: WellSummary) {
    setWell(selected);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(selected));
    } catch {
      // Selection still works in memory when browser storage is disabled.
    }
  }
  return (
    <SelectedWellContext value={{ well, selectWell }}>
      {children}
    </SelectedWellContext>
  );
}

export function useSelectedWell() {
  const selection = useContext(SelectedWellContext);
  if (!selection) throw new Error("SelectedWellProvider is missing.");
  return selection;
}
