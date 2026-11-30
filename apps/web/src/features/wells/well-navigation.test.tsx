import { afterEach, describe, expect, it } from "bun:test";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  demoWell,
  renderWorkspace,
  workspaceFixture,
} from "../../../tests/workspace-fixture";

let fixture: ReturnType<typeof workspaceFixture>;
afterEach(() => fixture?.restore());

describe("well selection and navigation", () => {
  it("opens a named well using a clean URL and restores the selection after remounting", async () => {
    fixture = workspaceFixture();
    const first = await renderWorkspace();
    const well = await screen.findByRole("button", { name: /DEMO-01/ });
    await act(async () => {
      fireEvent.click(well);
    });
    await screen.findByRole("heading", { name: "Wellbore workspace" });
    expect(first.router.state.location.pathname).toBe("/wellbore/geometry");
    expect(first.router.state.location.href).not.toContain(demoWell.id);
    first.unmount();
    const restored = await renderWorkspace("/wellbore/geometry");
    await screen.findByRole("heading", { name: "Wellbore workspace" });
    expect(screen.queryByText("DEMO-01")).not.toBeNull();
    expect(restored.router.state.location.pathname).toBe("/wellbore/geometry");
  });

  it("returns to the well list when a workspace opens without a selection", async () => {
    fixture = workspaceFixture();
    const app = await renderWorkspace("/wellbore/survey");
    await screen.findByRole("button", { name: /DEMO-01/ });
    await waitFor(() => expect(app.router.state.location.pathname).toBe("/"));
  });

  it("recovers safely from invalid stored selection data", async () => {
    fixture = workspaceFixture();
    sessionStorage.setItem("mudflow-selected-well", "{invalid");
    const app = await renderWorkspace("/wellbore/program");
    await screen.findByRole("button", { name: /DEMO-01/ });
    expect(app.router.state.location.pathname).toBe("/");
  });
});
