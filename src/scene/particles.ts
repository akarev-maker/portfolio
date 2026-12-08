import * as THREE from "three";
import { CURL_AXIS, CURL_PIVOT, type Sculpture } from "./sculptures";

/**
 * GPU morph between two sculptures. `position` holds one sculpture and
 * `aTarget` the next; uMorph runs 0 → 1 between them. Particles near the top
 * of the arriving sculpture move first, so a change reads as a wave sweeping
 * down the form, and each particle swings around the vertical axis on its way.
 */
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
      uPivot: { value: new THREE.Vector3(...CURL_PIVOT) },
      uAxis: { value: new THREE.Vector3(...CURL_AXIS) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aTarget;
      attribute float aSeed;
      attribute float aToneFrom;
      attribute float aToneTo;
      attribute float aFlowFrom;
      attribute float aFlowTo;
      attribute float aRigFrom;
      attribute float aRigTo;

      uniform float uMorph;
      uniform float uTime;
      uniform float uTurbulence;
      uniform float uPixelRatio;
      uniform float uDim;
      uniform float uCurl;
      uniform float uSize;
      uniform vec3 uPivot;
      uniform vec3 uAxis;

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

      void main() {
        float delay = clamp(0.5 - aTarget.y * 0.45, 0.0, 1.0) * 0.75 + aSeed * 0.25;
        float m = clamp((uMorph - delay * 0.4) / 0.6, 0.0, 1.0);
        float t = m * m * m * (m * (m * 6.0 - 15.0) + 10.0);

        vec3 from = rig(position, aRigFrom);
        vec3 to = rig(aTarget, aRigTo);
        vec3 pos = mix(from, to, t);

        float travel = sin(3.14159 * t) * uTurbulence;
        pos = spinY(pos, travel * (0.55 + aSeed * 0.5));
        vec3 q = pos * 2.4 + aSeed * 11.0;
        vec3 swirl = vec3(
          sin(q.y + uTime * 0.9) + cos(q.z * 1.3 - uTime * 0.6),
          sin(q.z + uTime * 0.7) + cos(q.x * 1.2 + uTime * 0.5),
          sin(q.x + uTime * 0.8) + cos(q.y * 1.1 - uTime * 0.4)
        );
        pos += swirl * (0.07 * travel + 0.003 * uTurbulence);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;

        float size = mix(0.55, 1.5, fract(aSeed * 7.13));
        float glint = step(0.986, fract(aSeed * 91.7));
        float twinkle = 0.5 + 0.5 * sin(uTime * (1.4 + aSeed * 3.0) + aSeed * 40.0);
        gl_PointSize = uSize * size * (1.0 + glint * 0.9) * uPixelRatio / max(-mv.z, 0.5);

        float lit = mix(pulse(aFlowFrom), pulse(aFlowTo), t);
        vec3 color = mix(toneColor(aToneFrom), toneColor(aToneTo), t);
        float brightness = mix(0.35, 1.0, fract(aSeed * 13.7)) + glint * twinkle * 2.2 + lit * 1.8;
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
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(particleSeeds(count), 1));
  geometry.setAttribute("aToneFrom", attr(initial.tones, 1));
  geometry.setAttribute("aToneTo", attr(initial.tones, 1));
  geometry.setAttribute("aFlowFrom", attr(initial.flow, 1));
  geometry.setAttribute("aFlowTo", attr(initial.flow, 1));
  geometry.setAttribute("aRigFrom", attr(initial.rig, 1));
  geometry.setAttribute("aRigTo", attr(initial.rig, 1));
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
}

/**
 * Starts a direct morph to `next` from wherever the particles are now, for
 * jumps that skip exhibits (the index, the 1–4 keys, wrapping from 04 to 01).
 */
export function retargetFromCurrent(geometry: THREE.BufferGeometry, next: Sculpture, morph: number) {
  const get = (name: string) => (geometry.getAttribute(name) as THREE.BufferAttribute).array as Float32Array;
  const from = get("position");
  const to = get("aTarget");
  const seed = get("aSeed");
  const count = seed.length;
  const discrete: [Float32Array, Float32Array][] = [
    [get("aToneFrom"), get("aToneTo")],
    [get("aFlowFrom"), get("aFlowTo")],
    [get("aRigFrom"), get("aRigTo")],
  ];
  for (let i = 0; i < count; i += 1) {
    const t = blend(morph, seed[i], to[i * 3 + 1]);
    for (let k = 0; k < 3; k += 1) {
      const j = i * 3 + k;
      from[j] += (to[j] - from[j]) * t;
    }
    if (t >= 0.5) for (const [a, b] of discrete) a[i] = b[i];
  }
  touch(geometry, "position", "aToneFrom", "aFlowFrom", "aRigFrom");
  write(geometry, "aTarget", next.positions);
  write(geometry, "aToneTo", next.tones);
  write(geometry, "aFlowTo", next.flow);
  write(geometry, "aRigTo", next.rig);
}

function write(geometry: THREE.BufferGeometry, name: string, values: Float32Array) {
  const attribute = geometry.getAttribute(name) as THREE.BufferAttribute;
  (attribute.array as Float32Array).set(values);
  attribute.needsUpdate = true;
}

function touch(geometry: THREE.BufferGeometry, ...names: string[]) {
  for (const name of names) (geometry.getAttribute(name) as THREE.BufferAttribute).needsUpdate = true;
}

/** CPU copy of the vertex shader's per-particle easing. */
export function blend(morph: number, seed: number, targetY: number): number {
  const delay = Math.min(1, Math.max(0, 0.5 - targetY * 0.45)) * 0.75 + seed * 0.25;
  const m = Math.min(1, Math.max(0, (morph - delay * 0.4) / 0.6));
  return m * m * m * (m * (m * 6 - 15) + 10);
}
