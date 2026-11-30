import { Link } from "@tanstack/react-router";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowRight, Folder } from "lucide-react";
import type { Project } from "validation";
import { ProjectArchiveLabel, ProjectStatusLabel } from "./project-ui";

function ProjectLink({ project }: { project: Project }) {
  return (
    <Link
      to="/projects/$projectId"
      params={{ projectId: project.id }}
      className="flex min-w-0 items-center gap-3 rounded-sm hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Folder aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <span className="min-w-0">
        <span className="block break-words font-medium">{project.name}</span>
        <span className="mt-1 block break-words text-xs text-muted-foreground">
          {project.field}
        </span>
      </span>
    </Link>
  );
}

const columns: ColumnDef<Project>[] = [
  {
    id: "project",
    header: "Project / Oilfield",
    cell: ({ row }) => <ProjectLink project={row.original} />,
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-1">
        <ProjectStatusLabel status={row.original.status} />
        <ProjectArchiveLabel archived={row.original.archived_at !== null} />
      </div>
    ),
  },
  {
    accessorKey: "startDate",
    header: "Start date",
    cell: ({ row }) => row.original.startDate ?? "—",
  },
  {
    accessorKey: "endDate",
    header: "End date",
    cell: ({ row }) => row.original.endDate ?? "—",
  },
  {
    accessorKey: "currency",
    header: "Currency",
    cell: ({ row }) => row.original.currency ?? "—",
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <Link
        to="/projects/$projectId"
        params={{ projectId: row.original.id }}
        aria-label={`Open ${row.original.name}`}
        className="inline-flex size-9 items-center justify-center rounded-md hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    ),
  },
];

export function ProjectTable({ rows }: { rows: Project[] }) {
  // Rows already represent a filtered server page; never paginate them again.
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualFiltering: true,
  });

  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    className="px-4 py-3 font-medium"
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.original.id}
                className="border-b last:border-0 hover:bg-muted/30"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 tabular-nums">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y lg:hidden">
        {rows.map((project) => (
          <li key={project.id}>
            <Link
              to="/projects/$projectId"
              params={{ projectId: project.id }}
              className="block space-y-3 p-4 hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <div className="flex items-center gap-3">
                <Folder
                  aria-hidden="true"
                  className="size-5 shrink-0 text-primary"
                />
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium">{project.name}</p>
                  <p className="break-words text-sm text-muted-foreground">
                    {project.field}
                  </p>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 pl-8">
                <ProjectStatusLabel status={project.status} />
                <ProjectArchiveLabel archived={project.archived_at !== null} />
                <span className="text-xs text-muted-foreground">
                  {project.currency ?? "No currency"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {project.startDate ?? "No start date"}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
