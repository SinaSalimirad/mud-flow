import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Compass, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSelectedWell } from "./selected-well";
import { WellPagination, WellQueryError, WellSkeleton } from "./well-ui";
import { wellsQuery } from "./wells.api";

export function WellSelector() {
  const { well, status, selectWell, clearWell, retry } = useSelectedWell();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const choices = useQuery({ ...wellsQuery(page), enabled: open });
  const label = status === "checking" ? "Checking well…" : well?.name ?? "Select well";

  return (
    <Dialog.Root open={open} onOpenChange={(value) => { setOpen(value); if (value) setPage(1); }}>
      <Dialog.Trigger asChild>
        <Button variant="outline" size="sm" className="max-w-[45vw] min-w-0 sm:max-w-52" aria-label={well ? `Change selected well: ${well.name}` : "Select well"}>
          <Compass /><span className="truncate">{label}</span><ChevronDown />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/25" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border bg-card shadow-lg outline-none">
          <header className="flex items-start justify-between gap-3 border-b p-4">
            <div>
              <Dialog.Title className="font-semibold">Select engineering well</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted-foreground">Only available wells in available projects can be selected.</Dialog.Description>
            </div>
            <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close well selector"><X /></Button></Dialog.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {status === "error" && <div className="space-y-2 p-4"><p role="alert" className="text-sm text-destructive">The stored selection could not be verified.</p><Button variant="outline" onClick={retry}>Retry verification</Button></div>}
            {choices.isPending && <WellSkeleton />}
            {choices.error && <div className="p-4"><WellQueryError error={choices.error} retry={() => { void choices.refetch(); }} /></div>}
            {choices.data && !choices.error && (
              <>
                {!choices.data.data.length && <p className="p-6 text-sm text-muted-foreground">No available wells.</p>}
                <ul className="divide-y">
                  {choices.data.data.map((item) => (
                    <li key={item.id}>
                      <button type="button" className="flex w-full items-center gap-3 p-4 text-left hover:bg-accent"
                        onClick={() => { selectWell(item); setOpen(false); }}>
                        <Compass className="size-4 shrink-0 text-primary" />
                        <span className="min-w-0 flex-1"><span className="block break-words font-medium">{item.name}</span><span className="block text-xs text-muted-foreground">{item.project_name}</span></span>
                        {well?.id === item.id && <span className="text-xs text-primary">Selected</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                <WellPagination page={page} hasNext={choices.data.meta.has_next} pending={choices.isFetching} onChange={setPage} />
              </>
            )}
          </div>
          {status !== "empty" && <footer className="border-t p-4"><Button variant="outline" onClick={() => { clearWell(); setOpen(false); }}>Clear selection</Button></footer>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
