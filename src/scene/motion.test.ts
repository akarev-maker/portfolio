import { describe, expect, it } from "vitest";
import { motionSettings } from "./motion";

describe("motion settings", () => {
  it("keeps turbulence and parallax on by default", () => {
    expect(motionSettings(false)).toEqual({ turbulence: 1, parallax: 1 });
  });

  it("turns both off when the visitor prefers reduced motion", () => {
    expect(motionSettings(true)).toEqual({ turbulence: 0, parallax: 0 });
  });
});
