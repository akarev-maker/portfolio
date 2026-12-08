import { describe, expect, it } from "vitest";
import { parseHash, routeToHash, stepExhibit } from "./hash";

const morning = { view: "stage" as const, slug: "morning-briefing" as const, caseOpen: false };

describe("hash routes", () => {
  it("falls back to the first exhibit when the hash is empty or unknown", () => {
    expect(parseHash("")).toEqual(morning);
    expect(parseHash("#/")).toEqual(morning);
    expect(parseHash("#/nope")).toEqual(morning);
    expect(parseHash("#/work/not-a-project")).toEqual(morning);
  });

  it("focuses a sculpture without opening the case study", () => {
    expect(parseHash("#/work/speakwell")).toEqual({
      view: "stage",
      slug: "speakwell",
      caseOpen: false,
    });
  });

  it("opens the case study only on the /case suffix", () => {
    expect(parseHash("#/work/trust-boundary/case")).toEqual({
      view: "stage",
      slug: "trust-boundary",
      caseOpen: true,
    });
  });

  it("opens the profile", () => {
    expect(parseHash("#/profile")).toEqual({ view: "profile" });
  });

  it("round-trips stage and profile routes", () => {
    const routes = [
      morning,
      { view: "stage" as const, slug: "speakwell" as const, caseOpen: false },
      { view: "stage" as const, slug: "trust-boundary" as const, caseOpen: true },
      { view: "profile" as const },
    ];
    for (const route of routes) {
      expect(parseHash(routeToHash(route))).toEqual(route);
    }
    expect(routeToHash(morning)).toBe("#/work/morning-briefing");
  });

  it("wraps exhibit steps at both ends", () => {
    expect(stepExhibit("morning-briefing", -1)).toBe("trust-boundary");
    expect(stepExhibit("trust-boundary", 1)).toBe("morning-briefing");
    expect(stepExhibit("speakwell", 1)).toBe("repcounter");
  });
});
