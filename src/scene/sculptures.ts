import type { ExhibitSlug } from "../data/portfolio";

export const DESKTOP_PARTICLES = 28000;
export const MOBILE_PARTICLES = 12000;

export function particleCount(viewportWidth: number): number {
  return viewportWidth < 768 ? MOBILE_PARTICLES : DESKTOP_PARTICLES;
}

export function breachFraction(positions: Float32Array): number {
  const count = positions.length / 3;
  if (count === 0) return 0;
  let hits = 0;
  for (let i = 0; i < count; i += 1) {
    if (positions[i * 3] > 0.35 && positions[i * 3 + 1] > 0) hits += 1;
  }
  return hits / count;
}

export function generateSculpture(slug: ExhibitSlug, count: number): Float32Array {
  const out = new Float32Array(count * 3);
  if (slug === "morning-briefing") fillBriefing(out, count);
  else if (slug === "speakwell") fillSpeakwell(out, count);
  else if (slug === "repcounter") fillRepcounter(out, count);
  else fillTrust(out, count);
  return out;
}

function write(out: Float32Array, index: number, x: number, y: number, z: number) {
  out[index * 3] = x;
  out[index * 3 + 1] = y;
  out[index * 3 + 2] = z;
}

function fillBriefing(out: Float32Array, count: number) {
  for (let band = 0; band < 19; band += 1) {
    const start = Math.floor((band * count) / 19);
    const end = Math.floor(((band + 1) * count) / 19);
    const span = Math.max(1, end - start - 1);
    const angle = Math.PI * (0.55 + (band / 18) * 0.9);
    const cx = Math.cos(angle) * 0.72;
    const cz = Math.sin(angle) * 0.72;
    for (let i = start; i < end; i += 1) {
      const t = (i - start) / span;
      const lean = 0.45 + Math.abs(t - 0.5) * 0.9;
      const coil = band * 0.4 + t * Math.PI * 6;
      const y = (t - 0.5) * 1.35;
      write(
        out,
        i,
        cx * lean + Math.cos(coil) * 0.07,
        y,
        cz * lean + Math.sin(coil) * 0.07,
      );
    }
  }
}

function fibonacci(index: number, total: number, radius: number) {
  const y = 1 - (2 * (index + 0.5)) / Math.max(1, total);
  const ring = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = Math.PI * (3 - Math.sqrt(5)) * index;
  return {
    x: Math.cos(theta) * ring * radius,
    y: y * radius,
    z: Math.sin(theta) * ring * radius,
  };
}

function fillSpeakwell(out: Float32Array, count: number) {
  const rings = Math.floor(count * 0.28);
  const shell = count - rings;
  const shift = -0.55;
  for (let i = 0; i < shell; i += 1) {
    const p = fibonacci(i, shell, 0.62);
    write(out, i, p.x + shift, p.y, p.z);
  }
  for (let i = 0; i < rings; i += 1) {
    const angle = (i / rings) * Math.PI * 2;
    const upper = i % 2 === 0;
    write(
      out,
      shell + i,
      Math.cos(angle) * 0.78 + shift,
      upper ? 0.22 : -0.18,
      Math.sin(angle) * 0.78,
    );
  }
}

const JOINTS: readonly [number, number, number][] = [
  [0, 0.95, 0],
  [0, 0.68, 0],
  [0, 0.32, 0],
  [-0.28, 0.7, 0],
  [0.28, 0.7, 0],
  [-0.42, 0.38, 0.04],
  [0.42, 0.38, 0.04],
  [-0.5, 0.08, 0.06],
  [0.5, 0.08, 0.06],
  [-0.14, 0.28, 0],
  [0.14, 0.28, 0],
  [-0.16, -0.28, 0.02],
  [0.16, -0.28, 0.02],
  [-0.16, -0.82, 0],
  [0.16, -0.82, 0],
];

function fillRepcounter(out: Float32Array, count: number) {
  const shift = -0.8;
  for (let i = 0; i < count; i += 1) {
    const joint = i % JOINTS.length;
    const next = (joint + 1) % JOINTS.length;
    const along = ((i * 17) % 100) / 100;
    const chain = i % 5 === 0;
    const a = JOINTS[joint];
    const b = JOINTS[chain ? next : joint];
    const jitter = (((i * 13) % 100) / 100 - 0.5) * 0.05;
    write(
      out,
      i,
      a[0] + (b[0] - a[0]) * (chain ? along : 0) + jitter + shift,
      a[1] + (b[1] - a[1]) * (chain ? along : 0) + jitter * 0.6,
      a[2] + jitter * 0.4,
    );
  }
}

function fillTrust(out: Float32Array, count: number) {
  const breachCount = Math.ceil(count * 0.1);
  const shellCount = count - breachCount;
  for (let i = 0; i < shellCount; i += 1) {
    const p = fibonacci(i, shellCount, 0.98);
    const seam = p.x > 0.02 && Math.abs(Math.atan2(p.z, Math.max(p.x, 0.001))) < 0.42;
    write(out, i, seam ? -Math.abs(p.x) - 0.04 : p.x, p.y, p.z);
  }
  for (let i = 0; i < breachCount; i += 1) {
    const t = i / Math.max(1, breachCount - 1);
    write(out, shellCount + i, 0.48 + t * 0.62, 0.08 + ((i * 17) % 80) / 100, ((i % 9) - 4) * 0.04);
  }
}
