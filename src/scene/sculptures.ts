import type { ExhibitSlug } from "../data/portfolio";

export const DESKTOP_PARTICLES = 28000;
export const MOBILE_PARTICLES = 12000;

/**
 * Particle tones. Silver is the structure, dim is a faint shell or surface
 * behind it, amber marks highlights, crimson marks the breach.
 */
export const TONE = { silver: 0, amber: 1, crimson: 2, dim: 3 } as const;


export type Sculpture = {
  positions: Float32Array;
  /** One TONE value per particle. */
  tones: Float32Array;
  /** 0..1 along a path that light pulses travel toward 1; -1 means no pulse. */
  flow: Float32Array;
  /** 0..1 share of the curl rotation applied around CURL_PIVOT and CURL_AXIS; 0 means static. */
  rig: Float32Array;
  /** 0..1 bar position around VOICE_RING; the shader stretches the bar with a speaking voice. -1 means static. */
  voice: Float32Array;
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
  readonly voice: Float32Array;
  readonly rand: () => number;
  index = 0;

  constructor(readonly count: number, seed: number) {
    this.positions = new Float32Array(count * 3);
    this.tones = new Float32Array(count);
    this.flow = new Float32Array(count).fill(-1);
    this.rig = new Float32Array(count);
    this.voice = new Float32Array(count).fill(-1);
    this.rand = mulberry32(seed);
  }

  get full() {
    return this.index >= this.count;
  }

  share(fraction: number) {
    return Math.floor(this.count * fraction);
  }

  add(x: number, y: number, z: number, tone: number = TONE.silver, flow = -1, rig = 0, voice = -1) {
    if (this.full) return;
    const i = this.index;
    this.positions[i * 3] = x;
    this.positions[i * 3 + 1] = y;
    this.positions[i * 3 + 2] = z;
    this.tones[i] = tone;
    this.flow[i] = flow;
    this.rig[i] = rig;
    this.voice[i] = voice;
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
        this.voice[src],
      );
    }
  }

  result(): Sculpture {
    return { positions: this.positions, tones: this.tones, flow: this.flow, rig: this.rig, voice: this.voice };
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
 * 01 Morning Briefing: the email itself. A letter rises out of an open
 * envelope against a sunrise; on it, a masthead and three ranked stories.
 * Nineteen source cards drop toward the envelope, with pulses running down
 * their trails into it.
 * ------------------------------------------------------------------------- */
export const BRIEFING_SOURCES = 19;

const ENVELOPE = { halfW: 0.46, bottom: -0.6, top: -0.08, z: 0.12 };
const LETTER = { halfW: 0.34, top: 0.5, z: 0.04 };

function outline(c: Cloud, n: number, corners: Vec3[], tone: number = TONE.silver, jitter = 0.0018) {
  const { rand } = c;
  const lengths = corners.map((p, i) => {
    const q = corners[(i + 1) % corners.length];
    return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  });
  const total = lengths.reduce((sum, l) => sum + l, 0);
  for (let k = 0; k < n; k += 1) {
    let pick = rand() * total;
    let i = 0;
    while (pick > lengths[i] && i < lengths.length - 1) pick -= lengths[i++];
    const p = lerp3(corners[i], corners[(i + 1) % corners.length], pick / lengths[i]);
    c.add(p[0] + c.gauss(jitter), p[1] + c.gauss(jitter), p[2] + c.gauss(jitter), tone);
  }
}

const letterPoint = (u: number, v: number, d = 0): Vec3 => [u, v, LETTER.z + d];

/** A line of "words": dashes with gaps, between u0 and u1 at height v. */
function textLine(c: Cloud, n: number, u0: number, u1: number, v: number, tone: number, rows = 1, place = letterPoint) {
  const { rand } = c;
  const words: [number, number][] = [];
  let u = u0;
  while (u < u1) {
    const w = 0.02 + rand() * 0.06;
    words.push([u, Math.min(u1, u + w)]);
    u += w + 0.014;
  }
  for (let k = 0; k < n; k += 1) {
    const [a, b] = words[Math.floor(rand() * words.length)];
    const row = Math.floor(rand() * rows) * 0.006;
    c.add(...place(a + (b - a) * rand(), v - row + c.gauss(0.0012), c.gauss(0.002)), tone);
  }
}

function briefing(c: Cloud) {
  const { rand } = c;
  const E = ENVELOPE;
  const L = LETTER;

  // Sunrise behind everything: a half disc of faint light and a ring of rays.
  const sunCenter: Vec3 = [0, E.top, -0.34];
  const sun = c.share(0.1);
  for (let k = 0; k < sun; k += 1) {
    const a = rand() * Math.PI;
    const part = rand();
    if (part < 0.45) {
      const r = 0.78 + c.gauss(0.004);
      c.add(sunCenter[0] + Math.cos(a) * r, sunCenter[1] + Math.sin(a) * r, sunCenter[2], TONE.amber);
    } else if (part < 0.7) {
      const ray = (Math.floor(rand() * 11) + 0.5) / 11;
      const r = 0.86 + rand() * 0.16;
      const ang = ray * Math.PI;
      c.add(sunCenter[0] + Math.cos(ang) * r, sunCenter[1] + Math.sin(ang) * r, sunCenter[2], TONE.amber);
    } else {
      const r = 0.78 * Math.sqrt(rand());
      c.add(sunCenter[0] + Math.cos(a) * r, sunCenter[1] + Math.sin(a) * r, sunCenter[2] - 0.02, TONE.dim);
    }
  }

  // The letter, drawn only above the envelope's mouth so it sits inside the pocket.
  const lb = E.top + 0.01;
  outline(c, c.share(0.05), [
    [-L.halfW, lb, L.z], [-L.halfW, L.top, L.z], [L.halfW, L.top, L.z], [L.halfW, lb, L.z],
  ]);
  const paper = c.share(0.08);
  for (let k = 0; k < paper; k += 1) c.add((rand() * 2 - 1) * L.halfW, lb + rand() * (L.top - lb), L.z + c.gauss(0.002), TONE.dim);

  // Masthead: a small sun, the title, a rule.
  const mark = c.share(0.012);
  for (let k = 0; k < mark; k += 1) {
    const ray = rand() < 0.4;
    const a = Math.PI * (ray ? Math.floor(rand() * 7) / 6 : rand());
    const r = ray ? 0.04 + rand() * 0.016 : 0.028 * Math.sqrt(rand());
    c.add(...letterPoint(-0.27 + Math.cos(a) * r, 0.405 + Math.sin(a) * r), TONE.amber);
  }
  textLine(c, c.share(0.028), -0.2, 0.22, 0.43, TONE.silver, 4);
  const rule = c.share(0.008);
  for (let k = 0; k < rule; k += 1) c.add(...letterPoint(-L.halfW + 0.04 + rand() * (2 * L.halfW - 0.08), 0.37));

  // Three ranked stories; the top one is amber.
  [0.3, 0.17, 0.04].forEach((v, rank) => {
    const tone = rank === 0 ? TONE.amber : TONE.silver;
    const badge = c.share(0.005);
    for (let k = 0; k < badge; k += 1) {
      const a = rand() * Math.PI * 2;
      c.add(...letterPoint(-0.285 + Math.cos(a) * 0.017, v - 0.012 + Math.sin(a) * 0.017), tone);
    }
    textLine(c, c.share(rank === 0 ? 0.028 : 0.02), -0.245, 0.28 - rank * 0.05, v, tone, 3);
    textLine(c, c.share(0.011), -0.245, 0.29, v - 0.042, TONE.dim);
  });

  // Envelope: the back panel, the open flap folded up behind the letter, the front pocket.
  const back = c.share(0.05);
  for (let k = 0; k < back; k += 1) c.add((rand() * 2 - 1) * E.halfW, E.bottom + rand() * (E.top - E.bottom), E.z - 0.14, TONE.dim);
  outline(c, c.share(0.03), [[-E.halfW, E.top, E.z - 0.14], [0, E.top + 0.34, E.z - 0.26], [E.halfW, E.top, E.z - 0.14]]);
  outline(c, c.share(0.06), [
    [-E.halfW, E.bottom, E.z], [-E.halfW, E.top, E.z], [E.halfW, E.top, E.z], [E.halfW, E.bottom, E.z],
  ], TONE.silver, 0.0022);
  // The pocket's folds meet in a V below the mouth.
  outline(c, c.share(0.035), [[-E.halfW, E.bottom, E.z], [0, E.bottom + 0.27, E.z + 0.01], [E.halfW, E.bottom, E.z]]);
  outline(c, c.share(0.02), [[-E.halfW, E.top, E.z], [-0.14, E.bottom + 0.2, E.z + 0.01]]);
  outline(c, c.share(0.02), [[E.halfW, E.top, E.z], [0.14, E.bottom + 0.2, E.z + 0.01]]);
  const pocket = c.share(0.06);
  for (let k = 0; k < pocket; k += 1) c.add((rand() * 2 - 1) * E.halfW, E.bottom + rand() * (E.top - E.bottom), E.z + 0.005, TONE.dim);

  // Sources: 19 cards dropping toward the mouth of the envelope, each trailing a dotted path.
  const perCard = Math.floor(c.share(0.16) / BRIEFING_SOURCES);
  const perTrail = Math.floor(c.share(0.12) / BRIEFING_SOURCES);
  for (let i = 0; i < BRIEFING_SOURCES; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const lane = Math.floor(i / 2) / Math.ceil(BRIEFING_SOURCES / 2);
    const x = side * (0.5 + lane * 0.52) + (rand() - 0.5) * 0.08;
    const y = -0.3 + ((i * 7) % BRIEFING_SOURCES) / BRIEFING_SOURCES * 1.15;
    const z = -0.1 + Math.sin(i * 2.1) * 0.32;
    const tilt = (rand() - 0.5) * 0.7;
    const place = (u: number, v: number, d = 0): Vec3 => {
      const p = rotateZ(rotateY([u, v, d], -x * 0.6), tilt);
      return [p[0] + x, p[1] + y, p[2] + z];
    };
    const w = 0.075;
    const h = 0.052;
    outline(c, Math.floor(perCard * 0.5), [place(-w, -h), place(-w, h), place(w, h), place(w, -h)]);
    textLine(c, Math.floor(perCard * 0.25), -0.055, 0.035, 0.022, TONE.silver, 2, place);
    textLine(c, Math.floor(perCard * 0.25), -0.055, 0.055, -0.012, TONE.dim, 1, place);
    // Trail: a gentle curve from the card into the envelope's mouth. Pulses run toward the envelope.
    const end: Vec3 = [Math.max(-0.3, Math.min(0.3, x * 0.3)), E.top + 0.02, E.z - 0.05];
    const control: Vec3 = [x * 0.75, Math.max(y, E.top + 0.25), z * 0.5 + 0.1];
    for (let k = 0; k < perTrail; k += 1) {
      const t = rand();
      const p = lerp3(lerp3([x, y - h, z], control, t), lerp3(control, end, t), t);
      if (rand() < 0.55) c.add(p[0] + c.gauss(0.003), p[1] + c.gauss(0.003), p[2] + c.gauss(0.003), TONE.silver, t);
      else c.add(p[0] + c.gauss(0.006), p[1] + c.gauss(0.006), p[2] + c.gauss(0.006), TONE.dim, t);
    }
  }
}

/* ---------------------------------------------------------------------------
 * 02 SpeakWell: a studio microphone haloed by a live voice. A ring of bars
 * around the capsule moves like someone talking (syllables, phrases, pauses);
 * the shader animates it from VOICE_RING. The tips of the bars are amber.
 * ------------------------------------------------------------------------- */
const MIC = { center: [0, 0.3, 0] as Vec3, radius: 0.155, half: 0.13 };

/** The voice ring around the capsule: bars start at `inner` and stretch up to `length` outward. */
export const VOICE_RING = { center: [0, 0.3, -0.02] as Vec3, inner: 0.33, length: 0.42, bars: 92 };

/** Point on the capsule surface: y in [-half - radius, half + radius] around the capsule centre. */
function capsulePoint(y: number, angle: number, inset = 0): Vec3 {
  const { radius, half, center } = MIC;
  const over = Math.abs(y) - half;
  const r = (over > 0 ? Math.sqrt(Math.max(0, radius * radius - over * over)) : radius) - inset;
  return [center[0] + Math.cos(angle) * r, center[1] + y, center[2] + Math.sin(angle) * r];
}

function speakwell(c: Cloud) {
  const { rand } = c;
  const { center, radius, half } = MIC;
  const span = half + radius;

  // Grille: rings and meridians on the capsule.
  const grille = c.share(0.3);
  for (let k = 0; k < grille; k += 1) {
    if (rand() < 0.55) {
      const ring = Math.round(((rand() * 2 - 1) * span) / 0.034) * 0.034;
      c.add(...capsulePoint(ring + c.gauss(0.0015), rand() * Math.PI * 2));
    } else {
      const meridian = (Math.floor(rand() * 18) / 18) * Math.PI * 2;
      c.add(...capsulePoint((rand() * 2 - 1) * span, meridian + c.gauss(0.004)));
    }
  }
  const mesh = c.share(0.08);
  for (let k = 0; k < mesh; k += 1) c.add(...capsulePoint((rand() * 2 - 1) * span, rand() * Math.PI * 2, 0.004), TONE.dim);
  const band = c.share(0.025);
  for (let k = 0; k < band; k += 1) {
    const a = rand() * Math.PI * 2;
    const r = radius + 0.008;
    c.add(center[0] + Math.cos(a) * r, center[1] + (rand() - 0.5) * 0.03, center[2] + Math.sin(a) * r);
  }

  // U-shaped yoke hugging the capsule, then the stem.
  const arm = 0.205;
  const bend = 0.06;
  const yoke = c.share(0.06);
  for (let k = 0; k < yoke; k += 1) {
    const part = rand();
    if (part < 0.5) {
      const side = part < 0.25 ? -1 : 1;
      c.add(side * arm + c.gauss(0.006), bend + rand() * (center[1] - bend + 0.02), c.gauss(0.006));
    } else {
      const a = -Math.PI * rand();
      c.add(Math.cos(a) * arm + c.gauss(0.006), bend + Math.sin(a) * arm + c.gauss(0.006), c.gauss(0.006));
    }
  }
  const knobs = c.share(0.008);
  for (let k = 0; k < knobs; k += 1) {
    const side = k % 2 === 0 ? -1 : 1;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.03;
    c.add(side * (arm + 0.012), center[1] + Math.cos(a) * r, Math.sin(a) * r);
  }
  const stem = c.share(0.03);
  const stemTop = bend - arm;
  for (let k = 0; k < stem; k += 1) {
    const y = stemTop - rand() * (stemTop + 0.55);
    const a = rand() * Math.PI * 2;
    c.add(Math.cos(a) * 0.016, y, Math.sin(a) * 0.016);
  }
  const base = c.share(0.05);
  for (let k = 0; k < base; k += 1) {
    const a = rand() * Math.PI * 2;
    const rim = rand() < 0.5;
    const r = rim ? 0.2 : 0.2 * Math.sqrt(rand());
    c.add(Math.cos(a) * r, -0.55 + (rim ? c.gauss(0.004) : 0), Math.sin(a) * r, rim ? TONE.silver : TONE.dim);
  }

  // The voice ring. The bottom of the circle stays open for the stem.
  const ring = VOICE_RING;
  const bars: number[] = [];
  for (let b = 0; b < ring.bars; b += 1) {
    const w = b / ring.bars;
    if (Math.abs(w - 0.5) > 0.085) bars.push(w);
  }
  const barPoint = (w: number, f: number, spread: number): Vec3 => {
    const a = Math.PI / 2 - w * Math.PI * 2;
    const r = ring.inner + f * ring.length;
    const across = c.gauss(spread);
    return [
      ring.center[0] + Math.cos(a) * r - Math.sin(a) * across,
      ring.center[1] + Math.sin(a) * r + Math.cos(a) * across,
      ring.center[2] + c.gauss(0.004),
    ];
  };
  const body = c.share(0.3);
  for (let k = 0; k < body; k += 1) {
    const w = bars[Math.floor(rand() * bars.length)];
    c.add(...barPoint(w, rand(), 0.0034), TONE.silver, -1, 0, w);
  }
  const tips = c.share(0.06);
  for (let k = 0; k < tips; k += 1) {
    const w = bars[Math.floor(rand() * bars.length)];
    c.add(...barPoint(w, 0.965 + rand() * 0.035, 0.004), TONE.amber, -1, 0, w);
  }
  // A faint baseline circle the bars rise from.
  const baseline = c.share(0.03);
  for (let k = 0; k < baseline; k += 1) {
    const w = bars[Math.floor(rand() * bars.length)] + (rand() - 0.5) / ring.bars;
    const a = Math.PI / 2 - w * Math.PI * 2;
    const r = ring.inner - 0.022 + c.gauss(0.002);
    c.add(ring.center[0] + Math.cos(a) * r, ring.center[1] + Math.sin(a) * r, ring.center[2], TONE.dim);
  }
  while (!c.full) c.add(...capsulePoint((rand() * 2 - 1) * span, rand() * Math.PI * 2));
}

/* ---------------------------------------------------------------------------
 * 03 RepCounter AI: an anatomical figure, turned three-quarters, doing a
 * dumbbell curl. The body is a dim shell; the tracked pose is drawn inside it,
 * with the measured shoulder, elbow and wrist in amber and an elbow-angle arc.
 * The left forearm is rigged and curls in the shader.
 * ------------------------------------------------------------------------- */
const FIGURE_YAW = 0.5;

const POSE = {
  head: [0, 0.6, 0] as Vec3,
  neck: [0, 0.47, 0] as Vec3,
  shoulderL: [-0.2, 0.37, 0] as Vec3,
  elbowL: [-0.235, 0.09, 0.01] as Vec3,
  wristL: [-0.23, -0.17, 0.03] as Vec3,
  shoulderR: [0.2, 0.37, 0] as Vec3,
  elbowR: [0.235, 0.09, 0] as Vec3,
  wristR: [0.245, -0.17, 0.02] as Vec3,
  pelvis: [0, -0.1, 0] as Vec3,
  hipL: [-0.085, -0.14, 0] as Vec3,
  hipR: [0.085, -0.14, 0] as Vec3,
  kneeL: [-0.095, -0.47, 0.012] as Vec3,
  kneeR: [0.095, -0.47, 0.012] as Vec3,
  ankleL: [-0.1, -0.76, 0] as Vec3,
  ankleR: [0.1, -0.76, 0] as Vec3,
};

/** Elbow pivot and curl axis, in sculpture space (after the three-quarter turn). */
export const CURL_PIVOT: readonly [number, number, number] = rotateY(POSE.elbowL, FIGURE_YAW);
export const CURL_AXIS: readonly [number, number, number] = rotateY([-1, 0, 0], FIGURE_YAW);

/** Cross-sections of the torso, neck to crotch: [y, half-width, half-depth, forward offset]. */
const TORSO: [number, number, number, number][] = [
  [0.45, 0.075, 0.06, 0],
  [0.41, 0.17, 0.085, 0],
  [0.37, 0.192, 0.098, 0.004],
  [0.3, 0.182, 0.108, 0.014],
  [0.2, 0.163, 0.1, 0.012],
  [0.1, 0.133, 0.084, 0.004],
  [0.0, 0.138, 0.086, 0],
  [-0.08, 0.158, 0.095, -0.006],
  [-0.15, 0.15, 0.09, 0],
];

function torsoAt(y: number) {
  for (let i = 0; i < TORSO.length - 1; i += 1) {
    const [y0, w0, d0, f0] = TORSO[i];
    const [y1, w1, d1, f1] = TORSO[i + 1];
    if (y <= y0 && y >= y1) {
      const t = (y0 - y) / (y0 - y1);
      const s = t * t * (3 - 2 * t);
      return { w: w0 + (w1 - w0) * s, d: d0 + (d1 - d0) * s, f: f0 + (f1 - f0) * s };
    }
  }
  return null;
}

function basis(axis: Vec3): [Vec3, Vec3] {
  const helper: Vec3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const u = normalize(cross(axis, helper));
  return [u, cross(axis, u)];
}

/** A point on the surface of a tapered limb from a to b, with a gentle muscle swell. */
function limbPoint(rand: () => number, a: Vec3, b: Vec3, r0: number, r1: number, swell: number): Vec3 {
  const axis = normalize([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const [u, v] = basis(axis);
  const t = rand();
  const r = r0 + (r1 - r0) * t + Math.sin(Math.PI * Math.min(1, t * 1.25)) * swell;
  const ang = rand() * Math.PI * 2;
  const p = lerp3(a, b, t);
  return [
    p[0] + (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * r,
    p[1] + (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * r,
    p[2] + (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * r,
  ];
}

function ellipsoidPoint(rand: () => number, center: Vec3, radii: Vec3): Vec3 {
  const d = randomOnSphere(rand);
  return [center[0] + d[0] * radii[0], center[1] + d[1] * radii[1], center[2] + d[2] * radii[2]];
}

function repcounter(c: Cloud) {
  const { rand } = c;
  const P = POSE;
  const put = (p: Vec3, tone: number = TONE.silver, flow = -1, rig = 0) => c.add(...rotateY(p, FIGURE_YAW), tone, flow, rig);
  const handL: Vec3 = [P.wristL[0], P.wristL[1] - 0.05, P.wristL[2] + 0.005];
  const handR: Vec3 = [P.wristR[0], P.wristR[1] - 0.05, P.wristR[2]];

  // Body shell, dim, so the tracked pose inside reads as the measurement.
  const shell = (share: number, sample: () => Vec3, rig = 0) => {
    const n = c.share(share);
    for (let k = 0; k < n; k += 1) put(sample(), TONE.dim, -1, rig);
  };
  shell(0.26, () => {
    const y = 0.45 - rand() * 0.6;
    const s = torsoAt(y)!;
    const a = rand() * Math.PI * 2;
    return [Math.cos(a) * s.w, y, Math.sin(a) * s.d + s.f];
  });
  shell(0.055, () => ellipsoidPoint(rand, P.head, [0.082, 0.104, 0.092]));
  shell(0.008, () => limbPoint(rand, [0, 0.44, 0], [0, 0.53, 0.005], 0.04, 0.036, 0));
  shell(0.02, () => ellipsoidPoint(rand, rand() < 0.5 ? [-0.19, 0.375, 0] : [0.19, 0.375, 0], [0.06, 0.055, 0.06]));
  shell(0.03, () => limbPoint(rand, P.shoulderL, P.elbowL, 0.047, 0.036, 0.008));
  shell(0.03, () => limbPoint(rand, P.shoulderR, P.elbowR, 0.047, 0.036, 0.008));
  shell(0.022, () => limbPoint(rand, P.elbowL, P.wristL, 0.038, 0.025, 0.006), 1);
  shell(0.022, () => limbPoint(rand, P.elbowR, P.wristR, 0.038, 0.025, 0.006));
  shell(0.006, () => ellipsoidPoint(rand, handL, [0.024, 0.042, 0.034]), 1);
  shell(0.006, () => ellipsoidPoint(rand, handR, [0.024, 0.042, 0.034]));
  shell(0.04, () => limbPoint(rand, P.hipL, P.kneeL, 0.074, 0.048, 0.01));
  shell(0.04, () => limbPoint(rand, P.hipR, P.kneeR, 0.074, 0.048, 0.01));
  shell(0.028, () => limbPoint(rand, P.kneeL, P.ankleL, 0.046, 0.03, 0.012));
  shell(0.028, () => limbPoint(rand, P.kneeR, P.ankleR, 0.046, 0.03, 0.012));
  shell(0.014, () => ellipsoidPoint(rand, rand() < 0.5 ? [-0.1, -0.785, 0.045] : [0.1, -0.785, 0.045], [0.036, 0.022, 0.076]));

  // Tracked skeleton: bright bones. The curling arm carries pulses from shoulder to wrist.
  const bones: { a: Vec3; b: Vec3; flow?: [number, number]; rig?: number }[] = [
    { a: P.head, b: P.neck },
    { a: P.neck, b: P.shoulderL },
    { a: P.neck, b: P.shoulderR },
    { a: P.neck, b: P.pelvis },
    { a: P.shoulderL, b: P.elbowL, flow: [0, 0.5] },
    { a: P.elbowL, b: P.wristL, flow: [0.5, 1], rig: 1 },
    { a: P.shoulderR, b: P.elbowR },
    { a: P.elbowR, b: P.wristR },
    { a: P.pelvis, b: P.hipL },
    { a: P.pelvis, b: P.hipR },
    { a: P.hipL, b: P.kneeL },
    { a: P.hipR, b: P.kneeR },
    { a: P.kneeL, b: P.ankleL },
    { a: P.kneeR, b: P.ankleR },
  ];
  const lengths = bones.map(({ a, b }) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const total = lengths.reduce((sum, l) => sum + l, 0);
  const boneCount = c.share(0.2);
  bones.forEach((bone, index) => {
    const n = Math.floor((boneCount * lengths[index]) / total);
    for (let k = 0; k < n; k += 1) {
      const t = rand();
      const p = lerp3(bone.a, bone.b, t);
      const flow = bone.flow ? bone.flow[0] + (bone.flow[1] - bone.flow[0]) * t : -1;
      put([p[0] + c.gauss(0.004), p[1] + c.gauss(0.004), p[2] + c.gauss(0.004)], TONE.silver, flow, bone.rig ?? 0);
    }
  });

  // Landmarks: small bright nodes; the three measured joints are amber with halos.
  const tracked = [P.shoulderL, P.elbowL, P.wristL];
  const landmarks: { p: Vec3; rig: number; amber: boolean }[] = [
    P.neck, P.shoulderR, P.elbowR, P.wristR, P.pelvis, P.hipL, P.hipR, P.kneeL, P.kneeR, P.ankleL, P.ankleR,
  ].map((p) => ({ p, rig: 0, amber: false }));
  landmarks.push({ p: P.shoulderL, rig: 0, amber: true }, { p: P.elbowL, rig: 0, amber: true }, { p: P.wristL, rig: 1, amber: true });
  const nodeCount = c.share(0.06);
  for (let k = 0; k < nodeCount; k += 1) {
    const { p, rig, amber } = landmarks[k % landmarks.length];
    const d = randomOnSphere(rand);
    const r = (amber ? 0.022 : 0.014) * Math.cbrt(rand());
    put([p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r], amber ? TONE.amber : TONE.silver, -1, rig);
  }
  const haloCount = c.share(0.018);
  for (let k = 0; k < haloCount; k += 1) {
    const index = k % tracked.length;
    const p = tracked[index];
    const a = rand() * Math.PI * 2;
    // Halos face the camera before the turn, so they read as screen-space markers.
    put([p[0] + Math.cos(a) * 0.04, p[1] + Math.sin(a) * 0.04, p[2] + 0.07], TONE.amber, -1, index === 2 ? 1 : 0);
  }

  // Elbow-angle arc in the curl plane, from the forearm (moves fully) to the upper arm (fixed).
  const arcCount = c.share(0.025);
  for (let k = 0; k < arcCount; k += 1) {
    const f = rand();
    const a = f * Math.PI * 0.94;
    const r = 0.12;
    put([P.elbowL[0] - 0.02, P.elbowL[1] - Math.cos(a) * r, P.elbowL[2] + Math.sin(a) * r], TONE.amber, -1, 1 - f);
  }

  // Dumbbells: a short bar through each hand with a plate at each end.
  while (!c.full) {
    const left = rand() < 0.5;
    const hand = left ? handL : handR;
    const part = rand();
    let p: Vec3;
    if (part < 0.3) {
      p = [hand[0] + (rand() - 0.5) * 0.17, hand[1] + c.gauss(0.005), hand[2] + c.gauss(0.005)];
    } else {
      const side = part < 0.65 ? -1 : 1;
      const a = rand() * Math.PI * 2;
      const r = rand() < 0.6 ? 0.048 : Math.sqrt(rand()) * 0.048;
      p = [hand[0] + side * (0.085 + rand() * 0.02), hand[1] + Math.cos(a) * r, hand[2] + Math.sin(a) * r];
    }
    put(p, TONE.silver, -1, left ? 1 : 0);
  }
}

function rotateY(v: Vec3, a: number): Vec3 {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [v[0] * cos + v[2] * sin, v[1], -v[0] * sin + v[2] * cos];
}

function rotateZ(v: Vec3, a: number): Vec3 {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [v[0] * cos - v[1] * sin, v[0] * sin + v[1] * cos, v[2]];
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
