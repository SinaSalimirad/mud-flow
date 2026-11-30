import {
  type QueryKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, RefreshCw } from "lucide-react";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { RowMenu } from "@/components/ui/row-menu";
import { ResourceTable } from "./resource-table";

type RecordState<T> = { mode: "create" } | { mode: "edit"; record: T };

type Props<T extends { id: string }> = {
  title: string;
  description: string;
  singular: string;
  queryKey: QueryKey;
  rows: T[];
  columns: ColumnDef<T>[];
  pending: boolean;
  fetching: boolean;
  error: Error | null;
  retry: () => void;
  getRecord: (id: string) => Promise<T>;
  remove: (id: string) => Promise<void>;
  label: (record: T) => string;
  editor: (record: T | undefined, close: () => void) => ReactNode;
  preview: (records: T[], selected: T | undefined) => ReactNode;
  showPreview: boolean;
};

function subscribeToDesktop(listener: () => void) {
  const media = window.matchMedia("(min-width: 1024px)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function isDesktop() {
  return window.matchMedia("(min-width: 1024px)").matches;
}

export function ResourcePanel<T extends { id: string }>(props: Props<T>) {
  const client = useQueryClient();
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop);
  const [selectedId, setSelectedId] = useState<string>();
  const [editor, setEditor] = useState<RecordState<T>>();
  const [deleting, setDeleting] = useState<T>();
  const selected =
    props.rows.find((row) => row.id === selectedId) ?? props.rows[0];
  const loadRecord = useMutation({
    mutationFn: props.getRecord,
    onSuccess: (record) => setEditor({ mode: "edit", record }),
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: props.remove,
    onSuccess: async () => {
      setDeleting(undefined);
      await client.invalidateQueries({ queryKey: props.queryKey, exact: true });
      toast.success(`${props.singular} deleted.`);
    },
    onError: (error) => toast.error(error.message),
  });
  const columns: ColumnDef<T>[] = [
    ...props.columns,
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <RowMenu
          label={props.label(row.original)}
          disabled={loadRecord.isPending || remove.isPending}
          onEdit={() => loadRecord.mutate(row.original.id)}
          onDelete={() => setDeleting(row.original)}
        />
      ),
    },
  ];
  const table = (
    <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div>
          <h2 className="font-semibold">{props.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {props.description}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={props.retry}
            disabled={props.fetching}
            aria-label="Refresh records"
          >
            <RefreshCw className={props.fetching ? "animate-spin" : ""} />
          </Button>
          <Button
            onClick={() => setEditor({ mode: "create" })}
            disabled={props.pending || !!props.error || loadRecord.isPending}
          >
            <Plus />
            Add {props.singular.toLowerCase()}
          </Button>
        </div>
      </div>
      {props.pending ? (
        <div
          className="space-y-3 border-t p-4"
          role="status"
          aria-label="Loading records"
        >
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-9 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : props.error ? (
        <div role="alert" className="space-y-3 border-t p-6">
          <p className="font-medium text-destructive">Could not load records</p>
          <p className="text-sm text-muted-foreground">{props.error.message}</p>
          <Button variant="outline" onClick={props.retry}>
            Retry
          </Button>
        </div>
      ) : (
        <ResourceTable
          rows={props.rows}
          columns={columns}
          selectedId={selected?.id}
          onSelect={setSelectedId}
        />
      )}
    </Card>
  );
  const preview = (
    <div className="min-w-0">
      {!props.pending && !props.error && props.preview(props.rows, selected)}
    </div>
  );
  return (
    <>
      {props.showPreview && desktop ? (
        <PanelGroup direction="horizontal" className="min-h-[480px]">
          <Panel defaultSize={68} minSize={45}>
            {table}
          </Panel>
          <PanelResizeHandle className="mx-2 w-1.5 rounded bg-border hover:bg-primary focus-visible:bg-primary" />
          <Panel defaultSize={32} minSize={25}>
            {preview}
          </Panel>
        </PanelGroup>
      ) : (
        <div className="space-y-4">
          {table}
          {props.showPreview && preview}
        </div>
      )}
      {editor &&
        props.editor(editor.mode === "edit" ? editor.record : undefined, () =>
          setEditor(undefined),
        )}
      {deleting && (
        <ConfirmDelete
          label={props.label(deleting)}
          pending={remove.isPending}
          onClose={() => setDeleting(undefined)}
          onConfirm={() => remove.mutate(deleting.id)}
        />
      )}
    </>
  );
}
