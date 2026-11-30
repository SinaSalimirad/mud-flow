import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function ResourceTable<T extends { id: string }>({
  rows,
  columns,
  selectedId,
  onSelect,
}: {
  rows: T[];
  columns: ColumnDef<T>[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    // Nullable columns must remain searchable even when their first row is empty.
    getColumnCanGlobalFilter: (column) => column.accessorFn !== undefined,
    getPaginationRowModel: getPaginationRowModel(),
    state: { globalFilter: filter },
    onGlobalFilterChange: setFilter,
    initialState: { pagination: { pageIndex: 0, pageSize: 20 } },
  });
  const count = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize } = table.getState().pagination;
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 border-y p-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <Input
          aria-label="Filter records"
          placeholder="Filter records…"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="max-w-xs"
        />
        <span className="ml-auto text-xs text-muted-foreground">
          {rows.length} records
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead className="bg-muted/60 text-xs text-muted-foreground">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                <th className="w-10 p-2">
                  <span className="sr-only">Select row</span>
                </th>
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    className="whitespace-nowrap px-3 py-3 text-left font-medium"
                    scope="col"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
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
                key={row.id}
                className={cn(
                  "border-b hover:bg-muted/50",
                  row.id === selectedId && "bg-accent text-accent-foreground",
                )}
              >
                <td className="p-2 text-center">
                  <button
                    type="button"
                    onClick={() => onSelect(row.id)}
                    aria-label={`Select row ${row.index + 1}`}
                    aria-pressed={row.id === selectedId}
                    className={cn(
                      "size-4 rounded-full border border-input",
                      row.id === selectedId &&
                        "border-primary bg-primary ring-2 ring-background ring-inset",
                    )}
                  />
                </td>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="whitespace-nowrap px-3 py-2">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {count === 0 && (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-4 py-12 text-center text-muted-foreground"
                >
                  {rows.length === 0
                    ? "No records yet. Add your first record."
                    : "No matching records."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2 p-3 text-xs text-muted-foreground">
        <span>
          {count === 0
            ? "0 records"
            : `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, count)} of ${count}`}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="page-size">Rows</label>
          <select
            id="page-size"
            className="rounded-md border bg-background p-1"
            value={pageSize}
            onChange={(event) => table.setPageSize(Number(event.target.value))}
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="icon"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
