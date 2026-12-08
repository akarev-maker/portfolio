import * as THREE from "three";

/**
 * Procedural surface maps, drawn once into canvases at startup. They give the
 * lights something to reveal: mortar joints and brick faces under grazing
 * light, board marks in concrete, and uneven gloss on the floor so its
 * reflections break up the way polished stone does.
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

/** Large polished stone tiles, 4 × 4 per texture. */
export function floorSurface(): Surface & { distortion: THREE.Texture } {
  const size = 1024;
  const tiles = 4;
  const n = noise(size, 4, 6, 11);
  const fine = noise(size, 64, 2, 12);
  const rand = seeded(13);
  const tone = Array.from({ length: tiles * tiles }, () => 0.85 + rand() * 0.3);
  const cell = size / tiles;
  const grout = (x: number, y: number) => {
    const gx = x % cell;
    const gy = y % cell;
    return Math.min(gx, cell - gx, gy, cell - gy) < 1.6;
  };
  const tileTone = (x: number, y: number) => tone[Math.floor(y / cell) * tiles + Math.floor(x / cell)];
  return {
    map: toTexture(
      size,
      (x, y) => {
        if (grout(x, y)) return [0.05, 0.05, 0.055];
        const v = (0.16 + n[y * size + x] * 0.07 + fine[y * size + x] * 0.025) * tileTone(x, y);
        return [v, v * 1.02, v * 1.07];
      },
      true,
    ),
    roughnessMap: toTexture(size, (x, y) => (grout(x, y) ? 0.42 : 0.26 + n[y * size + x] * 0.34), false),
    bumpMap: toTexture(size, (x, y) => (grout(x, y) ? 0 : 0.7 + fine[y * size + x] * 0.06), false),
    distortion: toTexture(size, (x, y) => n[y * size + x], false),
  };
}

/** Dark hand-made brick in stretcher bond, 6 courses tall, 3 bricks across. */
export function brickSurface(): Surface {
  const size = 512;
  const courses = 8;
  const across = 3;
  const n = noise(size, 8, 5, 21);
  const grain = noise(size, 96, 2, 22);
  const rand = seeded(23);
  const brickTone = Array.from({ length: courses * across * 2 }, () => [0.7 + rand() * 0.5, rand()] as const);
  const ch = size / courses;
  const cw = size / across;
  const brick = (x: number, y: number) => {
    const row = Math.floor(y / ch);
    const shifted = x + (row % 2) * (cw / 2);
    const col = Math.floor(shifted / cw) % across;
    const lx = shifted % cw;
    const ly = y % ch;
    const edge = Math.min(lx, cw - lx, ly, ch - ly);
    return { row, col, edge };
  };
  return {
    map: toTexture(
      size,
      (x, y) => {
        const { row, col, edge } = brick(x, y);
        if (edge < 3.2) return [0.2, 0.19, 0.175];
        const [k, hue] = brickTone[row * across + col];
        const v = (0.2 + n[y * size + x] * 0.1 + grain[y * size + x] * 0.05) * k;
        return [v * (1.18 + hue * 0.12), v * 0.98, v * 0.86];
      },
      true,
    ),
    bumpMap: toTexture(
      size,
      (x, y) => {
        const { edge } = brick(x, y);
        if (edge < 3.2) return 0.1;
        return 0.55 + Math.min(1, edge / 8) * 0.25 + grain[y * size + x] * 0.15;
      },
      false,
    ),
    roughnessMap: toTexture(size, (x, y) => 0.78 + grain[y * size + x] * 0.2, false),
  };
}

/** Board-formed concrete: vertical planks with tie holes, 8 boards per texture. */
export function concreteSurface(): Surface {
  const size = 512;
  const boards = 8;
  const n = noise(size, 6, 5, 31);
  const streak = noise(size, 32, 3, 32);
  const rand = seeded(33);
  const boardTone = Array.from({ length: boards }, () => 0.85 + rand() * 0.3);
  const bw = size / boards;
  const holes = [size * 0.25, size * 0.75];
  return {
    map: toTexture(
      size,
      (x, y) => {
        const b = Math.floor(x / bw);
        const lx = x % bw;
        const joint = Math.min(lx, bw - lx) < 1.2;
        const hole = holes.some((hy) => Math.hypot(lx - bw / 2, y - hy) < 4);
        const v = joint || hole ? 0.1 : (0.22 + n[y * size + x] * 0.09 + streak[y * size + ((x * 7) % size)] * 0.03) * boardTone[b];
        return [v, v * 1.01, v * 1.04];
      },
      true,
    ),
    bumpMap: toTexture(
      size,
      (x, y) => {
        const lx = x % bw;
        const joint = Math.min(lx, bw - lx) < 1.2;
        const hole = holes.some((hy) => Math.hypot(lx - bw / 2, y - hy) < 4);
        return joint || hole ? 0.2 : 0.6 + streak[y * size + ((x * 7) % size)] * 0.2;
      },
      false,
    ),
    roughnessMap: toTexture(size, (x, y) => 0.82 + n[y * size + x] * 0.15, false),
  };
}

export function repeat<T extends Surface>(surface: T, x: number, y: number): T {
  for (const texture of Object.values(surface)) (texture as THREE.Texture).repeat.set(x, y);
  return surface;
}
