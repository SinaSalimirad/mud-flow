import { describe, expect, it } from "bun:test";
import type { ColumnDef } from "@tanstack/react-table";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ResourceTable } from "./resource-table";

type Row = {
  id: string;
  name: string;
  grade: string | null;
  depth: number | null;
};
const columns: ColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "grade", header: "Grade" },
  { accessorKey: "depth", header: "Depth" },
];
const rows: Row[] = [
  { id: "1", name: "Conductor", grade: null, depth: null },
  { id: "2", name: "Production casing", grade: "P110", depth: 2300 },
];
function showTable(data = rows) {
  return render(
    <ResourceTable
      rows={data}
      columns={columns}
      selectedId={undefined}
      onSelect={() => {}}
    />,
  );
}

describe("wellbore table filtering", () => {
  it("finds a grade even when the first row has no grade", async () => {
    showTable();
    fireEvent.change(screen.getByRole("textbox", { name: "Filter records" }), {
      target: { value: "p110" },
    });
    await waitFor(() =>
      expect(screen.queryByText("Production casing")).not.toBeNull(),
    );
    expect(screen.queryByText("Conductor")).toBeNull();
  });

  it("finds numeric values when the first row has a null value", async () => {
    showTable();
    fireEvent.change(screen.getByRole("textbox", { name: "Filter records" }), {
      target: { value: "2300" },
    });
    await waitFor(() =>
      expect(screen.queryByText("Production casing")).not.toBeNull(),
    );
  });

  it("shows the filtered empty state and restores rows when the filter is cleared", async () => {
    showTable();
    const input = screen.getByRole("textbox", { name: "Filter records" });
    fireEvent.change(input, { target: { value: "missing" } });
    await screen.findByText("No matching records.");
    fireEvent.change(input, { target: { value: "" } });
    await screen.findByText("Production casing");
  });

  it("returns to the first page when filtering narrows a later page", async () => {
    showTable(
      Array.from({ length: 25 }, (_, index) => ({
        id: String(index),
        name: `Section ${index}`,
        grade: index === 0 ? "P110" : null,
        depth: index,
      })),
    );
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByText("Section 20");
    expect(
      within(screen.getByRole("table")).queryByText("Section 0"),
    ).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Filter records" }), {
      target: { value: "P110" },
    });
    await screen.findByText("Section 0");
    expect(
      screen
        .getByRole("button", { name: "Previous page" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });
});
