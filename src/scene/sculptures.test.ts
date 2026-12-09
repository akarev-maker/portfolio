import { describe, expect, it } from "vitest";
import type { ExhibitSlug } from "../data/portfolio";
import {
  BRIEFING_SOURCES,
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
      const { positions, tones, flow, rig, voice } = buildSculpture(slug, 3000);
      expect(positions).toHaveLength(9000);
      expect(tones).toHaveLength(3000);
      expect(flow).toHaveLength(3000);
      expect(rig).toHaveLength(3000);
      expect(voice).toHaveLength(3000);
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

  it("builds Morning Briefing as a letter and envelope fed by 19 sources", () => {
    const { positions, flow, tones } = buildSculpture("morning-briefing", 6000);
    let onPage = 0;
    let feeding = 0;
    for (let i = 0; i < flow.length; i += 1) {
      if (Math.abs(positions[i * 3]) < 0.5 && positions[i * 3 + 1] > -0.62 && positions[i * 3 + 1] < 0.52) onPage += 1;
      if (flow[i] >= 0) feeding += 1;
    }
    expect(BRIEFING_SOURCES).toBe(19);
    expect(onPage / flow.length).toBeGreaterThan(0.3);
    expect(feeding / flow.length).toBeGreaterThan(0.12);
    expect(toneFraction(tones, TONE.amber)).toBeGreaterThan(0);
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

  it("animates voice bars only on SpeakWell", () => {
    for (const slug of ["morning-briefing", "repcounter", "trust-boundary"] as const) {
      expect(buildSculpture(slug, 3000).voice.some((value) => value >= 0)).toBe(false);
    }
    const voice = buildSculpture("speakwell", 3000).voice;
    const bars = voice.filter((value) => value >= 0).length / voice.length;
    expect(bars).toBeGreaterThan(0.25);
    expect(bars).toBeLessThan(0.5);
  });
});
