import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const webgl = vi.hoisted(() => ({ enabled: false }));

vi.mock("./webgl", () => ({
  canUseWebGL: () => webgl.enabled,
}));

vi.mock("./scene/Gallery", () => ({
  Gallery: () => <div data-testid="gallery" />,
}));

describe("App", () => {
  beforeEach(() => {
    webgl.enabled = false;
    window.location.hash = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps the exhibits and email available without WebGL", () => {
    render(<App />);
    for (const title of ["Morning Briefing", "SpeakWell", "RepCounter AI", "Trust Boundary"]) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("andrewkarev7@gmail.com")).toBeInTheDocument();
    expect(screen.queryByTestId("gallery")).not.toBeInTheDocument();
  });

  it("opens a case study from the hash and keeps the gallery mounted", () => {
    webgl.enabled = true;
    window.location.hash = "#/work/repcounter/case";
    render(<App />);
    expect(screen.getAllByText("RepCounter AI").length).toBeGreaterThan(0);
    expect(screen.getByText(/50\/60/)).toBeInTheDocument();
    expect(screen.getByTestId("gallery")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(window.location.hash).toBe("#/work/repcounter");

    fireEvent.click(screen.getByRole("button", { name: /let[’']s talk/i }));
    expect(window.location.hash).toBe("#/profile");
    expect(screen.getByText("andrewkarev7@gmail.com")).toBeInTheDocument();
    expect(screen.getByTestId("gallery")).toBeInTheDocument();
  });

  it("closes the case study with Escape while the exercise select is focused", () => {
    webgl.enabled = true;
    window.location.hash = "#/work/repcounter/case";
    render(<App />);
    const select = screen.getByRole("combobox", { name: /exercise/i });
    select.focus();
    fireEvent.keyDown(select, { key: "Escape" });
    expect(window.location.hash).toBe("#/work/repcounter");
  });
});
