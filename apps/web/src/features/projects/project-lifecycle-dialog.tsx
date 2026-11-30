import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, ArchiveRestore } from "lucide-react";
import { toast } from "sonner";
import type { Project } from "validation";
import { Button } from "@/components/ui/button";
import { useSelectedWell } from "@/features/wells/selected-well";
import { wellKeys } from "@/features/wells/wells.api";
import { projectApi, projectKeys } from "./projects.api";

export function ProjectLifecycleDialog({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const restoring = project.archived_at !== null;
  const action = restoring ? "Restore" : "Archive";
  const client = useQueryClient();
  const { well, selectedProjectId, clearWell } = useSelectedWell();
  const mutation = useMutation({
    mutationFn: () =>
      restoring
        ? projectApi.restore(project.id)
        : projectApi.archive(project.id),
    onSuccess: async (record) => {
      await client.cancelQueries({ queryKey: projectKeys.detail(record.id), exact: true });
      client.setQueryData(projectKeys.detail(record.id), record);
      if (record.archived_at !== null && selectedProjectId === record.id && well) clearWell(well.id);
      await Promise.all([
        client.invalidateQueries({ queryKey: projectKeys.all }),
        client.invalidateQueries({ queryKey: wellKeys.all }),
      ]);
      toast.success(restoring ? "Project restored." : "Project archived.");
      onClose();
    },
  });

  return (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-foreground/25" />
        <AlertDialog.Content
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-card p-5 shadow-lg outline-none"
          onEscapeKeyDown={(event) => {
            if (mutation.isPending) event.preventDefault();
          }}
        >
          <AlertDialog.Title className="break-words font-semibold">
            {action} {project.name}?
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-muted-foreground">
            {restoring
              ? "The project becomes editable again. Archived wells remain archived."
              : "The project and its engineering records are preserved, but modifications to the project and its wellbore data will be blocked until restoration."}
          </AlertDialog.Description>
          {mutation.error && (
            <p
              role="alert"
              className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {mutation.error.message}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button variant="outline" disabled={mutation.isPending}>
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <Button
              disabled={mutation.isPending}
              variant={restoring ? "default" : "destructive"}
              onClick={() => mutation.mutate()}
            >
              {restoring ? <ArchiveRestore /> : <Archive />}
              {mutation.isPending ? "Working…" : action}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
