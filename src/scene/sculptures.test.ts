import { describe, expect, it } from "vitest";
import type { ExhibitSlug } from "../data/portfolio";
import { breachFraction, generateSculpture, particleCount } from "./sculptures";

const slugs: ExhibitSlug[] = [
  "morning-briefing",
  "speakwell",
  "repcounter",
  "trust-boundary",
];

describe("particle sculptures", () => {
  it("scales the particle count at the mobile breakpoint", () => {
    expect(particleCount(375)).toBe(12000);
    expect(particleCount(767)).toBe(12000);
    expect(particleCount(768)).toBe(28000);
    expect(particleCount(1440)).toBe(28000);
  });

  it("keeps every sculpture finite and inside the plinth radius", () => {
    for (const slug of slugs) {
      const cloud = generateSculpture(slug, 3000);
      expect(cloud).toHaveLength(9000);
      let max = 0;
      for (let i = 0; i < cloud.length; i += 3) {
        expect(Number.isFinite(cloud[i])).toBe(true);
        expect(Number.isFinite(cloud[i + 1])).toBe(true);
        expect(Number.isFinite(cloud[i + 2])).toBe(true);
        max = Math.max(max, Math.hypot(cloud[i], cloud[i + 1], cloud[i + 2]));
      }
      expect(max).toBeLessThanOrEqual(1.6);
    }
  });

  it("does not reuse the Morning Briefing cloud for Trust Boundary", () => {
    const morning = generateSculpture("morning-briefing", 3000);
    const trust = generateSculpture("trust-boundary", 3000);
    let total = 0;
    for (let i = 0; i < 90; i += 1) total += Math.abs(morning[i] - trust[i]);
    expect(total / 90).toBeGreaterThan(0.05);
  });

  it("splits Morning Briefing into 19 streams away from the origin", () => {
    const count = 3000;
    const cloud = generateSculpture("morning-briefing", count);
    for (let band = 0; band < 19; band += 1) {
      const start = Math.floor((band * count) / 19);
      const end = Math.floor(((band + 1) * count) / 19);
      let x = 0;
      let y = 0;
      let z = 0;
      const n = end - start;
      for (let i = start; i < end; i += 1) {
        x += cloud[i * 3];
        y += cloud[i * 3 + 1];
        z += cloud[i * 3 + 2];
      }
      expect(Math.hypot(x / n, y / n, z / n)).toBeGreaterThan(0.15);
    }
  });

  it("puts the breach only on the trust-boundary sculpture", () => {
    expect(breachFraction(generateSculpture("morning-briefing", 3000))).toBeLessThan(0.08);
    expect(breachFraction(generateSculpture("speakwell", 3000))).toBeLessThan(0.08);
    expect(breachFraction(generateSculpture("repcounter", 3000))).toBeLessThan(0.08);
    expect(breachFraction(generateSculpture("trust-boundary", 3000))).toBeGreaterThanOrEqual(0.08);
  });
});
