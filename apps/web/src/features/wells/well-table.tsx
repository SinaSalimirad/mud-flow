import { Link } from "@tanstack/react-router";
import { type ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { ArrowRight, Layers } from "lucide-react";
import type { WellManagementListItem } from "validation";
import { WellArchiveLabels, WellStatusLabel } from "./well-ui";

function WellName({ well }: { well: WellManagementListItem }) {
  return (
    <Link to="/wells/$wellId" params={{ wellId: well.id }} className="flex min-w-0 items-center gap-3 hover:text-primary">
      <Layers className="size-5 shrink-0 text-primary" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block break-words font-medium">{well.name}</span>
        <span className="block break-words text-xs text-muted-foreground">{well.project_name}</span>
      </span>
    </Link>
  );
}

function WellState({ well }: { well: WellManagementListItem }) {
  return (
    <div className="flex flex-wrap gap-1">
      <WellStatusLabel status={well.status} />
      <WellArchiveLabels archived={well.archived_at !== null} parentArchived={well.project_archived_at !== null} />
    </div>
  );
}

const columns: ColumnDef<WellManagementListItem>[] = [
  { id: "well", header: "Well / Project", cell: ({ row }) => <WellName well={row.original} /> },
  { accessorKey: "rig_name", header: "Rig" },
  { accessorKey: "designation", header: "Designation" },
  { accessorKey: "well_type", header: "Well type" },
  { accessorKey: "rig_type", header: "Rig type" },
  { id: "status", header: "Status", cell: ({ row }) => <WellState well={row.original} /> },
  { accessorKey: "spud_date", header: "Spud date" },
  { id: "actions", header: () => <span className="sr-only">Actions</span>, cell: ({ row }) => (
    <Link to="/wells/$wellId" params={{ wellId: row.original.id }} aria-label={`Open ${row.original.name}`}
      className="inline-flex size-9 items-center justify-center rounded-md hover:bg-accent"><ArrowRight className="size-4" /></Link>
  ) },
];

export function WellTable({ rows }: { rows: WellManagementListItem[] }) {
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualFiltering: true,
  });
  return (
    <>
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>{group.headers.map((header) => (
                <th key={header.id} scope="col" className="px-4 py-3 font-medium">{flexRender(header.column.columnDef.header, header.getContext())}</th>
              ))}</tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.original.id} className="border-b last:border-0 hover:bg-muted/30">
                {row.getVisibleCells().map((cell) => <td key={cell.id} className="px-4 py-3 capitalize">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y xl:hidden">
        {rows.map((well) => (
          <li key={well.id} className="space-y-3 p-4">
            <WellName well={well} />
            <p className="text-sm text-muted-foreground">{well.rig_name} · {well.well_type} · {well.rig_type}</p>
            <WellState well={well} />
            <Link to="/wells/$wellId" params={{ wellId: well.id }} className="inline-flex items-center gap-2 text-sm font-medium text-primary">
              View details <ArrowRight className="size-4" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
