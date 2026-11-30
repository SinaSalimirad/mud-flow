import { afterEach, describe, expect, it } from "bun:test";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  renderWorkspace,
  workspaceFixture,
} from "../../../tests/workspace-fixture";

let fixture: ReturnType<typeof workspaceFixture>;
afterEach(() => fixture?.restore());

function fill(label: string, value: string) {
  fireEvent.change(screen.getByRole("textbox", { name: label }), {
    target: { value },
  });
}

async function openWell() {
  fixture = workspaceFixture();
  const app = await renderWorkspace();
  fireEvent.click(await screen.findByRole("button", { name: /DEMO-01/ }));
  await screen.findByRole("heading", { name: "Geometry intervals" });
  return app;
}

const resources = [
  {
    tab: "Actual geometry",
    add: "Add interval",
    resource: "geometry/intervals",
    fields: [
      ["Top MD (m)", "0"],
      ["Bottom MD (m)", "1000"],
      ["Outside diameter (in)", "9.625"],
      ["Inside diameter (in)", "8.535"],
    ],
    edit: ["Bottom MD (m)", "1200"],
    field: "bottom_md_m",
  },
  {
    tab: "Geometry program",
    add: "Add section",
    resource: "geometry/program-sections",
    fields: [
      ["Planned hole diameter (in)", "12.25"],
      ["Planned casing OD (in)", "9.625"],
      ["Planned section TD (m)", "2000"],
    ],
    edit: ["Planned section TD (m)", "2200"],
    field: "planned_section_td_m",
  },
  {
    tab: "Survey stations",
    add: "Add station",
    resource: "survey-stations",
    fields: [
      ["Measured depth (m)", "1500"],
      ["Inclination (°)", "35"],
      ["Azimuth (°)", "45"],
    ],
    edit: ["Inclination (°)", "40"],
    field: "inclination_deg",
  },
] as const;

describe("wellbore workspace forms", () => {
  for (const resource of resources) {
    it(`creates, edits, reloads, and deletes ${resource.tab.toLowerCase()} through the UI`, async () => {
      let app = await openWell();
      fireEvent.click(screen.getByRole("link", { name: resource.tab }));
      fireEvent.click(
        await screen.findByRole("button", { name: resource.add }),
      );
      for (const [label, value] of resource.fields) fill(label, value);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Save record" }));
      });
      await waitFor(() =>
        expect(document.querySelector('[role="dialog"]')).toBeNull(),
      );
      expect(fixture.collections.get(resource.resource)).toHaveLength(1);
      const menu = screen.getByRole("button", { name: /Actions/ });
      fireEvent.pointerDown(menu, {
        button: 0,
        ctrlKey: false,
        pointerType: "mouse",
      });
      fireEvent.click(await screen.findByRole("menuitem", { name: /Edit/ }));
      await screen.findByRole("dialog");
      fill(resource.edit[0], resource.edit[1]);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Save record" }));
      });
      await waitFor(() =>
        expect(document.querySelector('[role="dialog"]')).toBeNull(),
      );
      const patch = fixture.requests.findLast(
        (request) => request.method === "PATCH",
      );
      expect(patch?.body).toEqual({
        [resource.field]: Number(resource.edit[1]),
      });
      const path = app.router.state.location.pathname;
      app.unmount();
      app = await renderWorkspace(path);
      await screen.findByRole("button", { name: /Actions/ });
      expect(
        within(screen.getByRole("table")).queryByText(resource.edit[1]),
      ).not.toBeNull();
      expect(
        fixture.collections.get(resource.resource)?.[0]?.[resource.field],
      ).toBe(Number(resource.edit[1]));
      fireEvent.pointerDown(screen.getByRole("button", { name: /Actions/ }), {
        button: 0,
        ctrlKey: false,
        pointerType: "mouse",
      });
      fireEvent.click(await screen.findByRole("menuitem", { name: /Delete/ }));
      const confirmation = await screen.findByRole("alertdialog");
      fireEvent.click(
        within(confirmation).getByRole("button", { name: "Delete" }),
      );
      await screen.findByText("No records yet. Add your first record.");
      expect(fixture.collections.get(resource.resource)).toHaveLength(0);
    });
  }

  it("requires explicit clearing of tubular properties when switching to open hole", async () => {
    await openWell();
    fireEvent.click(
      await screen.findByRole("button", { name: "Add interval" }),
    );
    fill("Top MD (m)", "0");
    fill("Bottom MD (m)", "1000");
    fill("Outside diameter (in)", "9.625");
    fill("Inside diameter (in)", "8.535");
    fill("Material grade", "P110");
    fireEvent.change(screen.getByRole("combobox", { name: "Section type" }), {
      target: { value: "open-hole" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save record" }));
    });
    await screen.findAllByText(
      "Open-hole intervals cannot contain tubular properties.",
    );
    expect(fixture.requests.some((request) => request.method === "POST")).toBe(
      false,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Clear tubular properties" }),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save record" }));
    });
    await waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeNull(),
    );
    expect(fixture.collections.get("geometry/intervals")?.[0]).toMatchObject({
      section_type: "open-hole",
      outer_diameter_inch: null,
      linear_weight_lb_ft: null,
      grade: null,
    });
  });

  it("retains entered values after a failed save and allows a retry", async () => {
    await openWell();
    fireEvent.click(screen.getByRole("link", { name: "Survey stations" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add station" }));
    fill("Measured depth (m)", "1500");
    fill("Inclination (°)", "35");
    fill("Azimuth (°)", "45");
    fixture.rejectNextSave();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save record" }));
    });
    await screen.findByText("Save rejected.");
    expect(
      (
        screen.getByRole("textbox", {
          name: "Measured depth (m)",
        }) as HTMLInputElement
      ).value,
    ).toBe("1500");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save record" }));
    });
    await waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeNull(),
    );
    expect(fixture.collections.get("survey-stations")).toHaveLength(1);
  });
});
