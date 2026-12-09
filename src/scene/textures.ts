import * as THREE from "three";

/**
 * Procedural surface maps, drawn once into canvases at startup. They give the
 * lights something to reveal: trowel marks and panel joints in the plaster,
 * and uneven gloss on the stone floor so its reflections break up.
 */

type Surface = { map: THREE.Texture; bumpMap: THREE.Texture; roughnessMap: THREE.Texture };

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable fractal value noise, 0..1, size × size. */
function noise(size: number, cells: number, octaves: number, seed: number): Float32Array {
  const rand = seeded(seed);
  const out = new Float32Array(size * size);
  let amplitude = 1;
  let total = 0;
  for (let o = 0; o < octaves; o += 1) {
    const n = cells << o;
    const grid = new Float32Array(n * n);
    for (let i = 0; i < grid.length; i += 1) grid[i] = rand();
    for (let y = 0; y < size; y += 1) {
      const gy = (y / size) * n;
      const y0 = Math.floor(gy);
      const fy = gy - y0;
      const sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < size; x += 1) {
        const gx = (x / size) * n;
        const x0 = Math.floor(gx);
        const fx = gx - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const a = grid[(y0 % n) * n + (x0 % n)];
        const b = grid[(y0 % n) * n + ((x0 + 1) % n)];
        const c = grid[((y0 + 1) % n) * n + (x0 % n)];
        const d = grid[((y0 + 1) % n) * n + ((x0 + 1) % n)];
        out[y * size + x] += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * amplitude;
      }
    }
    total += amplitude;
    amplitude *= 0.5;
  }
  for (let i = 0; i < out.length; i += 1) out[i] /= total;
  return out;
}

function toTexture(size: number, fill: (x: number, y: number) => number | [number, number, number], color: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const v = fill(x, y);
      const [r, g, b] = typeof v === "number" ? [v, v, v] : v;
      const i = (y * size + x) * 4;
      image.data[i] = Math.max(0, Math.min(255, r * 255));
      image.data[i + 1] = Math.max(0, Math.min(255, g * 255));
      image.data[i + 2] = Math.max(0, Math.min(255, b * 255));
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Honed dark stone floor: two large slabs per texture with hairline joints,
 * fine speckle and soft clouding. The gloss varies, so reflections pool and
 * break up the way they do on real honed stone.
 */
export function stoneSurface(): Surface & { distortion: THREE.Texture } {
  const size = 1024;
  const slabs = 2;
  const cloud = noise(size, 3, 6, 41);
  const speck = noise(size, 160, 1, 42);
  const fine = noise(size, 48, 2, 43);
  const rand = seeded(44);
  const tone = Array.from({ length: slabs * slabs }, () => 0.9 + rand() * 0.2);
  const cell = size / slabs;
  const joint = (x: number, y: number) => {
    const gx = x % cell;
    const gy = y % cell;
    return Math.min(gx, cell - gx, gy, cell - gy) < 1.2;
  };
  const slabTone = (x: number, y: number) => tone[Math.floor(y / cell) * slabs + Math.floor(x / cell)];
  return {
    map: toTexture(
      size,
      (x, y) => {
        if (joint(x, y)) return [0.05, 0.05, 0.052];
        const i = y * size + x;
        const fleck = speck[i] > 0.78 ? (speck[i] - 0.78) * 0.5 : 0;
        const v = (0.115 + cloud[i] * 0.05 + fine[i] * 0.02 + fleck) * slabTone(x, y);
        return [v, v * 1.01, v * 1.035];
      },
      true,
    ),
    roughnessMap: toTexture(size, (x, y) => (joint(x, y) ? 0.7 : 0.34 + cloud[y * size + x] * 0.3 + fine[y * size + x] * 0.08), false),
    bumpMap: toTexture(size, (x, y) => (joint(x, y) ? 0.2 : 0.7 + fine[y * size + x] * 0.04), false),
    distortion: toTexture(size, (x, y) => cloud[y * size + x], false),
  };
}

/**
 * Charcoal lime plaster in wide panels: trowel clouding, a fine grain, and a
 * shadow-gap joint at the panel edge. One texture is one 2.4 m panel.
 */
export function plasterSurface(): Surface {
  const size = 512;
  const cloud = noise(size, 4, 6, 51);
  const trowel = noise(size, 10, 3, 52);
  const grain = noise(size, 128, 1, 53);
  const gap = (x: number) => Math.min(x, size - x) < 1.4;
  return {
    map: toTexture(
      size,
      (x, y) => {
        if (gap(x)) return [0.03, 0.03, 0.032];
        const i = y * size + x;
        // Trowel strokes: noise stretched along a diagonal.
        const stroke = trowel[((y + Math.floor(x * 0.35)) % size) * size + x];
        const v = 0.13 + cloud[i] * 0.05 + stroke * 0.025 + grain[i] * 0.015;
        return [v, v * 1.005, v * 1.02];
      },
      true,
    ),
    bumpMap: toTexture(
      size,
      (x, y) => (gap(x) ? 0.05 : 0.6 + trowel[((y + Math.floor(x * 0.35)) % size) * size + x] * 0.12 + grain[y * size + x] * 0.06),
      false,
    ),
    roughnessMap: toTexture(size, (x, y) => 0.78 + cloud[y * size + x] * 0.16, false),
  };
}

export function repeat<T extends Surface>(surface: T, x: number, y: number): T {
  for (const texture of Object.values(surface)) (texture as THREE.Texture).repeat.set(x, y);
  return surface;
}
