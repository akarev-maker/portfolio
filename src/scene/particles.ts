import * as THREE from "three";
import { CURL_AXIS, CURL_PIVOT, VOICE_RING, type Sculpture } from "./sculptures";

/**
 * GPU morph between two sculptures, driven directly by the scroll position.
 * `position` holds one sculpture and `aTarget` the next; uMorph runs 0 → 1.
 *
 * The first half takes the outgoing sculpture apart, top first, into a ring
 * of dust orbiting the plinth. The second half gathers the dust into the next
 * sculpture, from the base up. Halfway, every particle is in the ring, so
 * scrolling back and forth reads as one object dissolving and another forming.
 */

/** How much the per-particle delays spread the departures and arrivals. */
const STAGGER = 0.6;

export function createParticleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMorph: { value: 1 },
      uTime: { value: 0 },
      uTurbulence: { value: 1 },
      uPixelRatio: { value: 1 },
      uDim: { value: 1 },
      uCurl: { value: 0 },
      uSize: { value: 13 },
      uIntensity: { value: 0.5 },
      // 0 for a gentle scroll, 1 for a hard flick: the dust ring is thrown wider and spins faster.
      uFling: { value: 0 },
      // 0 → 1 as a band of light runs up a sculpture that has just locked into place; 1 when idle.
      uSweep: { value: 1 },
      uPivot: { value: new THREE.Vector3(...CURL_PIVOT) },
      uAxis: { value: new THREE.Vector3(...CURL_AXIS) },
      uVoiceCenter: { value: new THREE.Vector3(...VOICE_RING.center) },
      uVoiceInner: { value: VOICE_RING.inner },
      uVoiceLength: { value: VOICE_RING.length },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aTarget;
      attribute vec3 aScatter;
      attribute float aSeed;
      attribute float aToneFrom;
      attribute float aToneTo;
      attribute float aFlowFrom;
      attribute float aFlowTo;
      attribute float aRigFrom;
      attribute float aRigTo;
      attribute float aVoiceFrom;
      attribute float aVoiceTo;

      uniform float uMorph;
      uniform float uTime;
      uniform float uTurbulence;
      uniform float uPixelRatio;
      uniform float uDim;
      uniform float uCurl;
      uniform float uSize;
      uniform vec3 uPivot;
      uniform vec3 uAxis;
      uniform vec3 uVoiceCenter;
      uniform float uVoiceInner;
      uniform float uVoiceLength;
      uniform float uFling;
      uniform float uSweep;

      varying vec3 vColor;

      vec3 toneColor(float tone) {
        vec3 silver = vec3(0.78, 0.82, 0.88);
        if (tone < 0.5) return silver;
        if (tone < 1.5) return vec3(1.0, 0.62, 0.3);
        if (tone < 2.5) return vec3(1.0, 0.17, 0.14);
        return silver * 0.34;
      }

      vec3 rig(vec3 p, float weight) {
        if (weight <= 0.0) return p;
        float a = uCurl * weight;
        vec3 d = p - uPivot;
        return uPivot + d * cos(a) + cross(uAxis, d) * sin(a) + uAxis * dot(uAxis, d) * (1.0 - cos(a));
      }

      // A voice, as a level per bar: syllables about four times a second, grouped
      // into phrases with short pauses, with the energy moving between low and high bands.
      float voiceLevel(float bar) {
        float m = abs(bar * 2.0 - 1.0);
        float t = uTime;
        float phrase = smoothstep(0.18, 0.62, 0.5 + 0.38 * sin(t * 0.52) + 0.22 * sin(t * 1.37 + 1.0));
        float syllable = 0.55 + 0.45 * sin(t * 8.6 + 2.2 * sin(t * 2.1));
        float band = 0.5 + 0.5 * sin(m * 11.0 - t * 3.4) * cos(m * 4.3 + t * 1.6);
        float formant = exp(-pow((m - 0.42 - 0.18 * sin(t * 0.7)) * 3.2, 2.0));
        return 0.1 + phrase * syllable * (0.22 + 0.42 * band + 0.42 * formant);
      }

      // Bars of the voice ring stretch along their radius with the level.
      vec3 voice(vec3 p, float bar) {
        if (bar < 0.0) return p;
        vec2 d = p.xy - uVoiceCenter.xy;
        float r = max(length(d), 1e-4);
        float f = clamp((r - uVoiceInner) / uVoiceLength, 0.0, 1.0);
        float level = mix(0.55, voiceLevel(bar), uTurbulence);
        return vec3(uVoiceCenter.xy + d / r * (uVoiceInner + f * uVoiceLength * level), p.z);
      }

      float pulse(float flow) {
        if (flow < 0.0) return 0.0;
        float phase = fract(flow * 2.0 - uTime * 0.28);
        return pow(phase, 14.0);
      }

      vec3 spinY(vec3 p, float a) {
        float c = cos(a);
        float s = sin(a);
        return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
      }

      float ease(float x) {
        return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
      }

      void main() {
        vec3 from = voice(rig(position, aRigFrom), aVoiceFrom);
        vec3 to = voice(rig(aTarget, aRigTo), aVoiceTo);

        // Leave from the top down; arrive from the base up.
        float kOut = clamp(0.5 - position.y * 0.45, 0.0, 1.0) * 0.7 + aSeed * 0.3;
        float kIn = clamp(0.5 + aTarget.y * 0.45, 0.0, 1.0) * 0.7 + fract(aSeed * 7.31) * 0.3;
        float leave = ease(clamp(uMorph * 2.0 * (1.0 + ${STAGGER.toFixed(2)}) - ${STAGGER.toFixed(2)} * kOut, 0.0, 1.0));
        float arrive = ease(clamp((uMorph - 0.5) * 2.0 * (1.0 + ${STAGGER.toFixed(2)}) - ${STAGGER.toFixed(2)} * kIn, 0.0, 1.0));
        bool outgoing = uMorph < 0.5;

        vec3 middle = (from + to) * 0.5;
        float fling = uFling * uTurbulence;
        vec3 thrown = aScatter * vec3(1.0 + 0.5 * fling, 1.0 + 0.25 * fling, 1.0 + 0.5 * fling);
        vec3 dust = mix(middle, middle * 0.25 * (1.0 - 0.5 * fling) + thrown, uTurbulence);
        vec3 pos = outgoing ? mix(from, dust, leave) : mix(dust, to, arrive);
        float apart = outgoing ? leave : 1.0 - arrive;

        // The ring turns as you scroll, and drifts on its own while you hold it apart.
        pos = spinY(pos, apart * (1.1 + aSeed * 0.8 + fling * (1.4 + aSeed * 1.6)) * uTurbulence);
        vec3 q = pos * 2.4 + aSeed * 11.0;
        vec3 swirl = vec3(
          sin(q.y + uTime * 0.9) + cos(q.z * 1.3 - uTime * 0.6),
          sin(q.z + uTime * 0.7) + cos(q.x * 1.2 + uTime * 0.5),
          sin(q.x + uTime * 0.8) + cos(q.y * 1.1 - uTime * 0.4)
        );
        pos += swirl * (0.05 * apart * (1.0 + 1.2 * fling) + 0.003) * uTurbulence;

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;

        float size = mix(0.55, 1.5, fract(aSeed * 7.13));
        float glint = step(0.986, fract(aSeed * 91.7));
        float twinkle = 0.5 + 0.5 * sin(uTime * (1.4 + aSeed * 3.0) + aSeed * 40.0);
        gl_PointSize = uSize * size * (1.0 + glint * 0.9) * uPixelRatio / max(-mv.z, 0.5);

        float lit = (outgoing ? pulse(aFlowFrom) : pulse(aFlowTo)) * (1.0 - apart);
        vec3 tone = toneColor(outgoing ? aToneFrom : aToneTo);
        // Lock-in: a band of warm light climbs the finished sculpture, base to crown.
        float bandY = mix(-1.05, 1.3, uSweep);
        float band = exp(-pow((pos.y - bandY) / 0.13, 2.0)) * (1.0 - uSweep) * (1.0 - apart) * uTurbulence;

        vec3 color = mix(tone, vec3(0.8, 0.84, 0.9), apart);
        color = mix(color, vec3(1.0, 0.86, 0.66), band * 0.55);
        float brightness = mix(0.35, 1.0, fract(aSeed * 13.7)) + glint * twinkle * 2.2 + lit * 1.8
          + apart * (0.2 + 0.3 * fling) + band * 2.2;
        vColor = color * brightness * uDim;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;

      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = dot(p, p);
        if (d > 1.0) discard;
        float core = exp(-d * 4.5);
        gl_FragColor = vec4(vColor, core * uIntensity);
      }
    `,
  });
}

/** A stable random value per particle; it staggers the morph and sets size, brightness and twinkle. */
export function particleSeeds(count: number): Float32Array {
  const out = new Float32Array(count);
  let a = 0x9e3779b9;
  for (let i = 0; i < count; i += 1) {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    out[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return out;
}

/**
 * Where each particle waits while it is between sculptures: most in a tilted
 * ring orbiting the plinth, the rest in a loose haze around it.
 */
export function scatterPoints(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  let a = 0x2545f491;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-6, rand()))) * Math.cos(2 * Math.PI * rand());
  const tilt = 0.32;
  for (let i = 0; i < count; i += 1) {
    let x: number;
    let y: number;
    let z: number;
    if (rand() < 0.72) {
      const angle = rand() * Math.PI * 2;
      const r = 0.95 + gauss() * 0.12;
      x = Math.cos(angle) * r;
      z = Math.sin(angle) * r;
      y = gauss() * 0.045;
      // Tilt the ring toward the camera so it reads as an ellipse, not a line.
      const ty = y * Math.cos(tilt) - z * Math.sin(tilt);
      z = y * Math.sin(tilt) + z * Math.cos(tilt);
      y = ty;
    } else {
      const u = rand() * 2 - 1;
      const angle = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = 0.5 + Math.cbrt(rand()) * 0.85;
      x = Math.cos(angle) * s * r;
      y = u * r * 0.7;
      z = Math.sin(angle) * s * r;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

export function createParticleGeometry(initial: Sculpture): THREE.BufferGeometry {
  const count = initial.tones.length;
  const geometry = new THREE.BufferGeometry();
  const attr = (values: Float32Array, size: number) => {
    const attribute = new THREE.BufferAttribute(values.slice(), size);
    attribute.setUsage(THREE.DynamicDrawUsage);
    return attribute;
  };
  geometry.setAttribute("position", attr(initial.positions, 3));
  geometry.setAttribute("aTarget", attr(initial.positions, 3));
  geometry.setAttribute("aScatter", new THREE.BufferAttribute(scatterPoints(count), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(particleSeeds(count), 1));
  geometry.setAttribute("aToneFrom", attr(initial.tones, 1));
  geometry.setAttribute("aToneTo", attr(initial.tones, 1));
  geometry.setAttribute("aFlowFrom", attr(initial.flow, 1));
  geometry.setAttribute("aFlowTo", attr(initial.flow, 1));
  geometry.setAttribute("aRigFrom", attr(initial.rig, 1));
  geometry.setAttribute("aRigTo", attr(initial.rig, 1));
  geometry.setAttribute("aVoiceFrom", attr(initial.voice, 1));
  geometry.setAttribute("aVoiceTo", attr(initial.voice, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
  return geometry;
}

/** Loads an exact pair of sculptures into the buffers: `from` at uMorph 0, `to` at uMorph 1. */
export function setPair(geometry: THREE.BufferGeometry, from: Sculpture, to: Sculpture) {
  write(geometry, "position", from.positions);
  write(geometry, "aTarget", to.positions);
  write(geometry, "aToneFrom", from.tones);
  write(geometry, "aToneTo", to.tones);
  write(geometry, "aFlowFrom", from.flow);
  write(geometry, "aFlowTo", to.flow);
  write(geometry, "aRigFrom", from.rig);
  write(geometry, "aRigTo", to.rig);
  write(geometry, "aVoiceFrom", from.voice);
  write(geometry, "aVoiceTo", to.voice);
}

/**
 * Starts a direct morph to `next` from wherever the particles are now, for
 * jumps that skip exhibits (the index, the 1–4 keys).
 */
export function retargetFromCurrent(geometry: THREE.BufferGeometry, next: Sculpture, morph: number, turbulence = 1) {
  const get = (name: string) => (geometry.getAttribute(name) as THREE.BufferAttribute).array as Float32Array;
  const from = get("position");
  const to = get("aTarget");
  const scatter = get("aScatter");
  const seed = get("aSeed");
  const count = seed.length;
  const discrete: [Float32Array, Float32Array][] = [
    [get("aToneFrom"), get("aToneTo")],
    [get("aFlowFrom"), get("aFlowTo")],
    [get("aRigFrom"), get("aRigTo")],
    [get("aVoiceFrom"), get("aVoiceTo")],
  ];
  const p = [0, 0, 0];
  for (let i = 0; i < count; i += 1) {
    const s = morphState(morph, seed[i], from[i * 3 + 1], to[i * 3 + 1]);
    for (let k = 0; k < 3; k += 1) {
      const j = i * 3 + k;
      const middle = (from[j] + to[j]) * 0.5;
      const dust = middle + (middle * 0.25 + scatter[j] - middle) * turbulence;
      p[k] = s.outgoing ? from[j] + (dust - from[j]) * s.leave : dust + (to[j] - dust) * s.arrive;
    }
    const angle = s.apart * (1.1 + seed[i] * 0.8) * turbulence;
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    from[i * 3] = c * p[0] + sn * p[2];
    from[i * 3 + 1] = p[1];
    from[i * 3 + 2] = -sn * p[0] + c * p[2];
    if (!s.outgoing) for (const [a, b] of discrete) a[i] = b[i];
  }
  touch(geometry, "position", "aToneFrom", "aFlowFrom", "aRigFrom", "aVoiceFrom");
  write(geometry, "aTarget", next.positions);
  write(geometry, "aToneTo", next.tones);
  write(geometry, "aFlowTo", next.flow);
  write(geometry, "aRigTo", next.rig);
  write(geometry, "aVoiceTo", next.voice);
}

function write(geometry: THREE.BufferGeometry, name: string, values: Float32Array) {
  const attribute = geometry.getAttribute(name) as THREE.BufferAttribute;
  (attribute.array as Float32Array).set(values);
  attribute.needsUpdate = true;
}

function touch(geometry: THREE.BufferGeometry, ...names: string[]) {
  for (const name of names) (geometry.getAttribute(name) as THREE.BufferAttribute).needsUpdate = true;
}

/** CPU copy of the vertex shader's per-particle timing. `apart` is 0 when assembled and 1 in the dust ring. */
export function morphState(morph: number, seed: number, fromY: number, toY: number) {
  const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  const kOut = clamp01(0.5 - fromY * 0.45) * 0.7 + seed * 0.3;
  const kIn = clamp01(0.5 + toY * 0.45) * 0.7 + ((seed * 7.31) % 1) * 0.3;
  const leave = ease(clamp01(morph * 2 * (1 + STAGGER) - STAGGER * kOut));
  const arrive = ease(clamp01((morph - 0.5) * 2 * (1 + STAGGER) - STAGGER * kIn));
  const outgoing = morph < 0.5;
  return { leave, arrive, outgoing, apart: outgoing ? leave : 1 - arrive };
}
