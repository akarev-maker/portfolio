import type { ExhibitSlug } from "../data/portfolio";

export const DESKTOP_PARTICLES = 28000;
export const MOBILE_PARTICLES = 12000;

/** Particle tones. Silver is the structure; amber marks highlights; crimson marks the breach. */
export const TONE = { silver: 0, amber: 1, crimson: 2 } as const;

/** Elbow pivot for the RepCounter curl, in sculpture space. The shader rotates rigged particles around it. */
export const CURL_PIVOT: readonly [number, number, number] = [-0.31, 0.03, 0.02];

export type Sculpture = {
  positions: Float32Array;
  /** One TONE value per particle. */
  tones: Float32Array;
  /** 0..1 along a path that light pulses travel toward 1; -1 means no pulse. */
  flow: Float32Array;
  /** 0..1 share of the curl rotation applied around CURL_PIVOT; 0 means static. */
  rig: Float32Array;
};

export function particleCount(viewportWidth: number): number {
  return viewportWidth < 768 ? MOBILE_PARTICLES : DESKTOP_PARTICLES;
}

export function generateSculpture(slug: ExhibitSlug, count: number): Float32Array {
  return buildSculpture(slug, count).positions;
}

export function toneFraction(tones: Float32Array, ...wanted: number[]): number {
  if (tones.length === 0) return 0;
  let hits = 0;
  for (let i = 0; i < tones.length; i += 1) if (wanted.includes(tones[i])) hits += 1;
  return hits / tones.length;
}

export function buildSculpture(slug: ExhibitSlug, count: number): Sculpture {
  const cloud = new Cloud(count, SEEDS[slug]);
  if (slug === "morning-briefing") briefing(cloud);
  else if (slug === "speakwell") speakwell(cloud);
  else if (slug === "repcounter") repcounter(cloud);
  else trustBoundary(cloud);
  cloud.fillRemaining();
  return cloud.result();
}

const SEEDS: Record<ExhibitSlug, number> = {
  "morning-briefing": 19,
  speakwell: 45,
  repcounter: 107,
  "trust-boundary": 82,
};

type Vec3 = [number, number, number];

class Cloud {
  readonly positions: Float32Array;
  readonly tones: Float32Array;
  readonly flow: Float32Array;
  readonly rig: Float32Array;
  readonly rand: () => number;
  index = 0;

  constructor(readonly count: number, seed: number) {
    this.positions = new Float32Array(count * 3);
    this.tones = new Float32Array(count);
    this.flow = new Float32Array(count).fill(-1);
    this.rig = new Float32Array(count);
    this.rand = mulberry32(seed);
  }

  get full() {
    return this.index >= this.count;
  }

  share(fraction: number) {
    return Math.floor(this.count * fraction);
  }

  add(x: number, y: number, z: number, tone: number = TONE.silver, flow = -1, rig = 0) {
    if (this.full) return;
    const i = this.index;
    this.positions[i * 3] = x;
    this.positions[i * 3 + 1] = y;
    this.positions[i * 3 + 2] = z;
    this.tones[i] = tone;
    this.flow[i] = flow;
    this.rig[i] = rig;
    this.index += 1;
  }

  gauss(sigma: number) {
    const u = Math.max(1e-6, this.rand());
    const v = this.rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sigma;
  }

  /** Copies earlier particles with a little jitter so every slot is used and nothing sits at the origin. */
  fillRemaining() {
    const filled = this.index;
    if (filled === 0) return;
    while (!this.full) {
      const src = Math.floor(this.rand() * filled);
      this.add(
        this.positions[src * 3] + this.gauss(0.01),
        this.positions[src * 3 + 1] + this.gauss(0.01),
        this.positions[src * 3 + 2] + this.gauss(0.01),
        this.tones[src],
        this.flow[src],
        this.rig[src],
      );
    }
  }

  result(): Sculpture {
    return { positions: this.positions, tones: this.tones, flow: this.flow, rig: this.rig };
  }
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function randomOnSphere(rand: () => number): Vec3 {
  const z = rand() * 2 - 1;
  const theta = rand() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return [Math.cos(theta) * r, z, Math.sin(theta) * r];
}

/** Unique edges of an icosahedron subdivided `detail` times and projected to a sphere of `radius`. */
export function geodesicEdges(radius: number, detail: number): [Vec3, Vec3][] {
  const t = (1 + Math.sqrt(5)) / 2;
  let vertices: Vec3[] = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];
  let faces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const normalize = (v: Vec3): Vec3 => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  vertices = vertices.map(normalize);
  for (let level = 0; level < detail; level += 1) {
    const cache = new Map<string, number>();
    const mid = (a: number, b: number) => {
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      const hit = cache.get(key);
      if (hit !== undefined) return hit;
      vertices.push(normalize(lerp3(vertices[a], vertices[b], 0.5)));
      cache.set(key, vertices.length - 1);
      return vertices.length - 1;
    };
    const next: [number, number, number][] = [];
    for (const [a, b, c] of faces) {
      const ab = mid(a, b);
      const bc = mid(b, c);
      const ca = mid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  const seen = new Set<string>();
  const edges: [Vec3, Vec3][] = [];
  const scale = (v: Vec3): Vec3 => [v[0] * radius, v[1] * radius, v[2] * radius];
  for (const [a, b, c] of faces) {
    for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
      const key = p < q ? `${p}-${q}` : `${q}-${p}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([scale(vertices[p]), scale(vertices[q])]);
    }
  }
  return edges;
}

/* ---------------------------------------------------------------------------
 * 01 Morning Briefing: 19 signal streams spiral inward and collapse into a
 * dense, faceted core. Pulses run down each stream into the core.
 * ------------------------------------------------------------------------- */
export const BRIEFING_STREAMS = 19;

function briefing(c: Cloud) {
  const { rand } = c;
  const coreCount = c.share(0.22);
  const streamCount = c.count - coreCount;
  const perStream = Math.floor(streamCount / BRIEFING_STREAMS);
  const coreRadius = 0.27;

  for (let s = 0; s < BRIEFING_STREAMS; s += 1) {
    const theta0 = (s / BRIEFING_STREAMS) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const y0 = Math.sin(s * 2.399) * 0.68;
    const r0 = 1.02 + rand() * 0.2;
    const turn = Math.PI * (0.8 + rand() * 0.45);
    for (let k = 0; k < perStream; k += 1) {
      // Denser toward the core, sparse at the outer source.
      const t = 1 - Math.pow(rand(), 1.35);
      const r = coreRadius + (r0 - coreRadius) * Math.pow(1 - t, 1.15);
      const theta = theta0 + turn * t;
      const y = y0 * Math.pow(1 - t, 1.3);
      const spread = 0.028 * (1 - t) + 0.005;
      c.add(
        Math.cos(theta) * r + c.gauss(spread),
        y + c.gauss(spread),
        Math.sin(theta) * r + c.gauss(spread),
        TONE.silver,
        t,
      );
    }
  }

  const outer = geodesicEdges(coreRadius, 0);
  const inner = geodesicEdges(coreRadius * 0.55, 0).map(
    ([a, b]) => [rotateY(a, 0.6), rotateY(b, 0.6)] as [Vec3, Vec3],
  );
  while (!c.full) {
    const pick = rand();
    if (pick < 0.5) {
      const [a, b] = outer[Math.floor(rand() * outer.length)];
      const p = lerp3(a, b, rand());
      c.add(p[0] + c.gauss(0.004), p[1] + c.gauss(0.004), p[2] + c.gauss(0.004));
    } else if (pick < 0.78) {
      const [a, b] = inner[Math.floor(rand() * inner.length)];
      const p = lerp3(a, b, rand());
      // The ranked top of the briefing: a small warm crystal inside the core.
      c.add(p[0] + c.gauss(0.003), p[1] + c.gauss(0.003), p[2] + c.gauss(0.003), rand() < 0.4 ? TONE.amber : TONE.silver);
    } else {
      const d = randomOnSphere(rand);
      const r = Math.pow(rand(), 0.6) * coreRadius * 0.9;
      c.add(d[0] * r, d[1] * r, d[2] * r);
    }
  }
}

function rotateY(v: Vec3, a: number): Vec3 {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [v[0] * cos + v[2] * sin, v[1], -v[0] * sin + v[2] * cos];
}

function rotateX(v: Vec3, a: number): Vec3 {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [v[0], v[1] * cos - v[2] * sin, v[1] * sin + v[2] * cos];
}

function rotateZ(v: Vec3, a: number): Vec3 {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [v[0] * cos - v[1] * sin, v[0] * sin + v[1] * cos, v[2]];
}

/* ---------------------------------------------------------------------------
 * 02 SpeakWell: a harmonic voice orb inside waveform rings. Pulses ripple
 * outward ring by ring, like sound leaving a speaker.
 * ------------------------------------------------------------------------- */
export const SPEAKWELL_RINGS = 6;

function speakwell(c: Cloud) {
  const { rand } = c;
  const orbCount = c.share(0.5);
  const ringCount = c.share(0.44);

  for (let i = 0; i < orbCount; i += 1) {
    const d = randomOnSphere(rand);
    const theta = Math.atan2(d[2], d[0]);
    const phi = Math.acos(d[1]);
    const harmonic = 1 + 0.1 * Math.sin(phi * 6) * Math.sin(theta * 5);
    const shell = rand() < 0.78;
    const r = 0.4 * harmonic * (shell ? 1 + c.gauss(0.008) : Math.cbrt(rand()) * 0.92);
    c.add(d[0] * r, d[1] * r, d[2] * r);
  }

  const perRing = Math.floor(ringCount / SPEAKWELL_RINGS);
  for (let ring = 0; ring < SPEAKWELL_RINGS; ring += 1) {
    const radius = 0.52 + ring * 0.082;
    const waves = 5 + ring * 2;
    const amplitude = 0.012 + ring * 0.004;
    const tilt = 1.1 + ring * 0.05;
    const roll = (ring - 2.5) * 0.14;
    for (let k = 0; k < perRing; k += 1) {
      const a = rand() * Math.PI * 2;
      const r = radius + Math.sin(a * waves + ring) * amplitude;
      let p: Vec3 = [Math.cos(a) * r, c.gauss(0.006), Math.sin(a) * r];
      p = rotateZ(rotateX(p, tilt), roll);
      c.add(p[0] + c.gauss(0.004), p[1] + c.gauss(0.004), p[2] + c.gauss(0.004), TONE.silver, ring / SPEAKWELL_RINGS);
    }
  }

  while (!c.full) {
    const d = randomOnSphere(rand);
    const r = 1.18 + rand() * 0.22;
    c.add(d[0] * r, d[1] * r * 0.8, d[2] * r);
  }
}

/* ---------------------------------------------------------------------------
 * 03 RepCounter AI: an upper-body pose skeleton inside a joint lattice. The
 * left forearm is rigged and curls in the shader; the elbow, wrist, and
 * shoulder landmarks are highlighted, with an angle arc at the elbow.
 * ------------------------------------------------------------------------- */
const POSE = {
  head: [0, 0.64, 0] as Vec3,
  neck: [0, 0.45, 0] as Vec3,
  shoulderL: [-0.25, 0.36, 0.02] as Vec3,
  shoulderR: [0.25, 0.36, 0.02] as Vec3,
  elbowL: [...CURL_PIVOT] as Vec3,
  wristL: [CURL_PIVOT[0] + 0.02, CURL_PIVOT[1] - 0.3, CURL_PIVOT[2] + 0.02] as Vec3,
  elbowR: [0.33, 0.05, 0.02] as Vec3,
  wristR: [0.36, -0.26, 0.05] as Vec3,
  chest: [0, 0.2, 0.02] as Vec3,
  pelvis: [0, -0.24, 0] as Vec3,
  hipL: [-0.14, -0.27, 0] as Vec3,
  hipR: [0.14, -0.27, 0] as Vec3,
  thighL: [-0.16, -0.66, 0.02] as Vec3,
  thighR: [0.16, -0.66, 0.02] as Vec3,
};

function repcounter(c: Cloud) {
  const { rand } = c;
  const bones: { a: Vec3; b: Vec3; flowFrom?: number; flowTo?: number; rig?: number }[] = [
    { a: POSE.neck, b: POSE.chest },
    { a: POSE.chest, b: POSE.pelvis },
    { a: POSE.neck, b: POSE.shoulderL },
    { a: POSE.neck, b: POSE.shoulderR },
    { a: POSE.shoulderL, b: POSE.elbowL, flowFrom: 0, flowTo: 0.5 },
    { a: POSE.elbowL, b: POSE.wristL, flowFrom: 0.5, flowTo: 1, rig: 1 },
    { a: POSE.shoulderR, b: POSE.elbowR },
    { a: POSE.elbowR, b: POSE.wristR },
    { a: POSE.pelvis, b: POSE.hipL },
    { a: POSE.pelvis, b: POSE.hipR },
    { a: POSE.hipL, b: POSE.thighL },
    { a: POSE.hipR, b: POSE.thighR },
    { a: POSE.shoulderL, b: POSE.hipL },
    { a: POSE.shoulderR, b: POSE.hipR },
  ];
  const lengths = bones.map(({ a, b }) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const total = lengths.reduce((sum, l) => sum + l, 0);
  const boneCount = c.share(0.5);
  bones.forEach((bone, index) => {
    const n = Math.floor((boneCount * lengths[index]) / total);
    for (let k = 0; k < n; k += 1) {
      const t = rand();
      const p = lerp3(bone.a, bone.b, t);
      const flow = bone.flowFrom === undefined ? -1 : bone.flowFrom + (bone.flowTo! - bone.flowFrom) * t;
      c.add(p[0] + c.gauss(0.012), p[1] + c.gauss(0.012), p[2] + c.gauss(0.012), TONE.silver, flow, bone.rig ?? 0);
    }
  });

  // Landmark joints: dense volumetric nodes. Tracked ones are amber.
  const tracked = new Set<Vec3>([POSE.shoulderL, POSE.elbowL, POSE.wristL]);
  const joints: { p: Vec3; rig: number }[] = [
    POSE.neck, POSE.chest, POSE.pelvis, POSE.shoulderL, POSE.shoulderR, POSE.elbowL,
    POSE.elbowR, POSE.wristR, POSE.hipL, POSE.hipR, POSE.thighL, POSE.thighR,
  ].map((p) => ({ p, rig: 0 }));
  joints.push({ p: POSE.wristL, rig: 1 });
  const jointCount = c.share(0.14);
  for (let k = 0; k < jointCount; k += 1) {
    const { p, rig } = joints[k % joints.length];
    const amber = tracked.has(p);
    const d = randomOnSphere(rand);
    const r = (amber ? 0.042 : 0.03) * Math.cbrt(rand());
    c.add(p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r, amber ? TONE.amber : TONE.silver, -1, rig);
  }

  // Landmark halos around the tracked joints.
  const haloCount = c.share(0.04);
  const trackedList = [POSE.shoulderL, POSE.elbowL, POSE.wristL];
  for (let k = 0; k < haloCount; k += 1) {
    const index = k % trackedList.length;
    const p = trackedList[index];
    const a = rand() * Math.PI * 2;
    c.add(p[0] + Math.cos(a) * 0.075, p[1] + Math.sin(a) * 0.075, p[2] + c.gauss(0.003), TONE.amber, -1, index === 2 ? 1 : 0);
  }

  // Elbow angle arc. Each point takes the share of the curl that matches its place on the arc.
  const arcCount = c.share(0.025);
  const forearmAngle = Math.atan2(POSE.wristL[1] - CURL_PIVOT[1], POSE.wristL[0] - CURL_PIVOT[0]);
  const upperArmAngle = Math.atan2(POSE.shoulderL[1] - CURL_PIVOT[1], POSE.shoulderL[0] - CURL_PIVOT[0]);
  for (let k = 0; k < arcCount; k += 1) {
    // f = 0 at the forearm end (moves with the full curl), f = 1 at the upper arm (fixed).
    const f = rand();
    const angle = forearmAngle + (upperArmAngle - forearmAngle) * f;
    const r = 0.13;
    c.add(
      CURL_PIVOT[0] + Math.cos(angle) * r,
      CURL_PIVOT[1] + Math.sin(angle) * r,
      CURL_PIVOT[2] + c.gauss(0.002),
      TONE.amber,
      -1,
      1 - f,
    );
  }

  // Dumbbells: a bar with a plate at each end, held at both wrists.
  const bellCount = c.share(0.07);
  for (let k = 0; k < bellCount; k += 1) {
    const left = k % 2 === 0;
    const wrist = left ? POSE.wristL : POSE.wristR;
    const part = rand();
    let p: Vec3;
    if (part < 0.35) {
      p = [wrist[0] + c.gauss(0.006), wrist[1] + c.gauss(0.006), wrist[2] + (rand() - 0.5) * 0.2];
    } else {
      const side = part < 0.675 ? -1 : 1;
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.05;
      p = [wrist[0] + Math.cos(a) * r, wrist[1] + Math.sin(a) * r, wrist[2] + side * (0.1 + rand() * 0.025)];
    }
    c.add(p[0], p[1], p[2], TONE.silver, -1, left ? 1 : 0);
  }

  // Head: a hollow shell.
  const headCount = c.share(0.11);
  for (let k = 0; k < headCount; k += 1) {
    const d = randomOnSphere(rand);
    const r = 0.115 * (1 + c.gauss(0.02));
    c.add(POSE.head[0] + d[0] * r, POSE.head[1] + d[1] * r * 1.15, POSE.head[2] + d[2] * r);
  }

  // Torso lattice: a faint tapered cage of vertical ribs and rings.
  while (!c.full) {
    const v = rand();
    const width = 0.28 - v * 0.1;
    const y = 0.38 - v * 0.62;
    if (rand() < 0.55) {
      const rib = Math.floor(rand() * 10);
      const a = (rib / 10) * Math.PI * 2;
      c.add(Math.cos(a) * width, y, Math.sin(a) * width * 0.45);
    } else {
      const ringY = Math.round(v * 6) / 6;
      const a = rand() * Math.PI * 2;
      const w = 0.28 - ringY * 0.1;
      c.add(Math.cos(a) * w, 0.38 - ringY * 0.62, Math.sin(a) * w * 0.45);
    }
  }
}

/* ---------------------------------------------------------------------------
 * 04 Trust Boundary: a geodesic vault split by a fractured seam. Crimson attack
 * vectors pierce the seam from the upper right; the fracture glows amber.
 * ------------------------------------------------------------------------- */
export const TRUST_SEAM: Vec3 = normalize([1, 0.62, 0.34]);

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}

function trustBoundary(c: Cloud) {
  const { rand } = c;
  const radius = 0.62;
  const gap = 0.15;
  const edges = geodesicEdges(radius, 2);
  const seam = TRUST_SEAM;
  const side = (p: Vec3) => p[0] * seam[0] + p[1] * seam[1] + p[2] * seam[2];
  const split = (p: Vec3): Vec3 => {
    const s = side(p);
    if (s <= 0) return p;
    // Push the far shell away from the seam and twist it slightly: the boundary no longer holds.
    const moved = rotateZ([p[0] + seam[0] * gap, p[1] + seam[1] * gap, p[2] + seam[2] * gap], -0.06);
    return moved;
  };

  const shellCount = c.share(0.5);
  for (let k = 0; k < shellCount; k += 1) {
    const [a, b] = edges[Math.floor(rand() * edges.length)];
    const p = split(lerp3(a, b, rand()));
    c.add(p[0] + c.gauss(0.0035), p[1] + c.gauss(0.0035), p[2] + c.gauss(0.0035));
  }

  // Geodesic nodes.
  const nodeCount = c.share(0.08);
  for (let k = 0; k < nodeCount; k += 1) {
    const [a] = edges[Math.floor(rand() * edges.length)];
    const p = split(a);
    c.add(p[0] + c.gauss(0.008), p[1] + c.gauss(0.008), p[2] + c.gauss(0.008));
  }

  // Inner vault: a small cubic grid.
  const vaultCount = c.share(0.08);
  const cells = 4;
  for (let k = 0; k < vaultCount; k += 1) {
    const axis = Math.floor(rand() * 3);
    const u = (Math.floor(rand() * (cells + 1)) / cells - 0.5) * 0.3;
    const v = (Math.floor(rand() * (cells + 1)) / cells - 0.5) * 0.3;
    const w = (rand() - 0.5) * 0.3;
    const p: Vec3 = axis === 0 ? [w, u, v] : axis === 1 ? [u, w, v] : [u, v, w];
    c.add(p[0], p[1], p[2]);
  }

  // Fracture: shards scattered across the open seam, glowing amber.
  const fractureCount = c.share(0.1);
  for (let k = 0; k < fractureCount; k += 1) {
    const d = randomOnSphere(rand);
    // Project onto the seam plane, then out to the shell.
    const s = side(d);
    const onPlane = normalize([d[0] - seam[0] * s, d[1] - seam[1] * s, d[2] - seam[2] * s]);
    // Shards cluster at the shell, where the boundary tore.
    const r = radius * (0.55 + Math.pow(rand(), 0.25) * 0.5);
    const offset = rand() * gap;
    c.add(
      onPlane[0] * r + seam[0] * offset + c.gauss(0.01),
      onPlane[1] * r + seam[1] * offset + c.gauss(0.01),
      onPlane[2] * r + seam[2] * offset + c.gauss(0.01),
      TONE.amber,
    );
  }

  // Attack vectors: four crimson streams that converge on the seam and pierce it.
  const vectors: { from: Vec3; to: Vec3 }[] = [
    { from: [1.22, 0.78, 0.35], to: [0.18, 0.12, 0.08] },
    { from: [1.32, 0.28, 0.6], to: [0.22, -0.02, 0.12] },
    { from: [1.08, 1.0, -0.25], to: [0.14, 0.2, -0.02] },
    { from: [1.38, -0.12, 0.2], to: [0.24, -0.12, 0.04] },
  ];
  while (!c.full) {
    const v = vectors[Math.floor(rand() * vectors.length)];
    const t = Math.pow(rand(), 0.7);
    const p = lerp3(v.from, v.to, t);
    const spread = 0.012 * (1 - t) + 0.003;
    c.add(p[0] + c.gauss(spread), p[1] + c.gauss(spread), p[2] + c.gauss(spread), TONE.crimson, t);
  }
}
