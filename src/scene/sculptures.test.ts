import { describe, expect, it } from "vitest";
import type { ExhibitSlug } from "../data/portfolio";
import {
  BRIEFING_STREAMS,
  TONE,
  buildSculpture,
  generateSculpture,
  particleCount,
  toneFraction,
} from "./sculptures";

const slugs: ExhibitSlug[] = ["morning-briefing", "speakwell", "repcounter", "trust-boundary"];

describe("particle sculptures", () => {
  it("scales the particle count at the mobile breakpoint", () => {
    expect(particleCount(375)).toBe(12000);
    expect(particleCount(767)).toBe(12000);
    expect(particleCount(768)).toBe(28000);
    expect(particleCount(1440)).toBe(28000);
  });

  it("fills every slot with a finite point inside the plinth radius", () => {
    for (const slug of slugs) {
      const { positions, tones, flow, rig } = buildSculpture(slug, 3000);
      expect(positions).toHaveLength(9000);
      expect(tones).toHaveLength(3000);
      expect(flow).toHaveLength(3000);
      expect(rig).toHaveLength(3000);
      let max = 0;
      let atOrigin = 0;
      for (let i = 0; i < positions.length; i += 3) {
        const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
        expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)).toBe(true);
        const r = Math.hypot(x, y, z);
        if (r === 0) atOrigin += 1;
        max = Math.max(max, r);
      }
      expect(max).toBeLessThanOrEqual(1.6);
      expect(atOrigin).toBe(0);
    }
  });

  it("is deterministic, so a remount does not reshuffle the cloud", () => {
    expect(generateSculpture("speakwell", 2000)).toEqual(generateSculpture("speakwell", 2000));
  });

  it("gives each exhibit its own shape", () => {
    const clouds = slugs.map((slug) => generateSculpture(slug, 3000));
    for (let a = 0; a < clouds.length; a += 1) {
      for (let b = a + 1; b < clouds.length; b += 1) {
        let total = 0;
        for (let i = 0; i < 900; i += 1) total += Math.abs(clouds[a][i] - clouds[b][i]);
        expect(total / 900).toBeGreaterThan(0.05);
      }
    }
  });

  it("builds Morning Briefing as 19 streams around a dense core", () => {
    const count = 6000;
    const cloud = generateSculpture("morning-briefing", count);
    let core = 0;
    const sectors = new Set<number>();
    for (let i = 0; i < count; i += 1) {
      const [x, y, z] = [cloud[i * 3], cloud[i * 3 + 1], cloud[i * 3 + 2]];
      const r = Math.hypot(x, y, z);
      if (r < 0.32) core += 1;
      if (Math.hypot(x, z) > 0.95) {
        const angle = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
        sectors.add(Math.floor(angle * BRIEFING_STREAMS * 2));
      }
    }
    expect(core / count).toBeGreaterThan(0.25);
    expect(sectors.size).toBeGreaterThanOrEqual(BRIEFING_STREAMS);
  });

  it("uses crimson for the breach only on Trust Boundary", () => {
    for (const slug of ["morning-briefing", "speakwell", "repcounter"] as const) {
      expect(toneFraction(buildSculpture(slug, 3000).tones, TONE.crimson)).toBe(0);
    }
    const trust = buildSculpture("trust-boundary", 3000).tones;
    expect(toneFraction(trust, TONE.crimson, TONE.amber)).toBeGreaterThanOrEqual(0.08);
    expect(toneFraction(trust, TONE.crimson)).toBeGreaterThan(0);
  });

  it("rigs only the RepCounter forearm for the curl", () => {
    for (const slug of ["morning-briefing", "speakwell", "trust-boundary"] as const) {
      expect(buildSculpture(slug, 3000).rig.some((value) => value !== 0)).toBe(false);
    }
    const rig = buildSculpture("repcounter", 3000).rig;
    const rigged = rig.filter((value) => value > 0).length / rig.length;
    expect(rigged).toBeGreaterThan(0.02);
    expect(rigged).toBeLessThan(0.3);
  });
});
