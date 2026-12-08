import { describe, expect, it } from "vitest";
import { shouldStepExhibit } from "./nav";

describe("shouldStepExhibit", () => {
  it("steps only when the visitor is on the open stage", () => {
    expect(shouldStepExhibit({ caseOpen: false, profileOpen: false, target: null })).toBe(true);
    expect(shouldStepExhibit({ caseOpen: true, profileOpen: false, target: null })).toBe(false);
    expect(shouldStepExhibit({ caseOpen: false, profileOpen: true, target: null })).toBe(false);
  });

  it("does not step when the gesture starts inside a locked scroller", () => {
    const lock = document.createElement("div");
    lock.dataset.scrollLock = "";
    const inner = document.createElement("p");
    inner.id = "inner";
    lock.append(inner);
    expect(shouldStepExhibit({ caseOpen: false, profileOpen: false, target: inner })).toBe(false);
  });
});
