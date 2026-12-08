import * as THREE from "three";
import { CURL_PIVOT, type Sculpture } from "./sculptures";

/**
 * GPU morph between two sculptures. `position` holds the sculpture being left,
 * `aTarget` the one arriving; uMorph runs 0 → 1. Each particle starts its move
 * a little later than the last (aSeed), so the cloud dissolves and re-forms
 * instead of sliding as one block.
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

      varying vec3 vColor;

      vec3 toneColor(float tone) {
        vec3 silver = vec3(0.78, 0.82, 0.88);
        vec3 amber = vec3(1.0, 0.62, 0.3);
        vec3 crimson = vec3(1.0, 0.17, 0.14);
        return tone < 0.5 ? silver : (tone < 1.5 ? amber : crimson);
      }

      vec3 rig(vec3 p, float weight) {
        if (weight <= 0.0) return p;
        float a = uCurl * weight;
        float c = cos(a);
        float s = sin(a);
        vec3 d = p - uPivot;
        return uPivot + vec3(c * d.x - s * d.y, s * d.x + c * d.y, d.z);
      }

      float pulse(float flow) {
        if (flow < 0.0) return 0.0;
        float phase = fract(flow * 2.0 - uTime * 0.28);
        return pow(phase, 14.0);
      }

      void main() {
        float m = clamp((uMorph - aSeed * 0.3) / 0.7, 0.0, 1.0);
        float t = m * m * m * (m * (m * 6.0 - 15.0) + 10.0);

        vec3 from = rig(position, aRigFrom);
        vec3 to = rig(aTarget, aRigTo);
        vec3 pos = mix(from, to, t);

        vec3 q = pos * 2.6 + aSeed * 11.0;
        vec3 swirl = vec3(
          sin(q.y + uTime * 0.9) + cos(q.z * 1.3 - uTime * 0.6),
          sin(q.z + uTime * 0.7) + cos(q.x * 1.2 + uTime * 0.5),
          sin(q.x + uTime * 0.8) + cos(q.y * 1.1 - uTime * 0.4)
        );
        float scatter = sin(3.14159 * t);
        pos += swirl * (0.17 * scatter + 0.0035) * uTurbulence;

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
  geometry.setAttribute("position", new THREE.BufferAttribute(initial.positions.slice(), 3));
  geometry.setAttribute("aTarget", new THREE.BufferAttribute(initial.positions.slice(), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(particleSeeds(count), 1));
  geometry.setAttribute("aToneFrom", new THREE.BufferAttribute(initial.tones.slice(), 1));
  geometry.setAttribute("aToneTo", new THREE.BufferAttribute(initial.tones.slice(), 1));
  geometry.setAttribute("aFlowFrom", new THREE.BufferAttribute(initial.flow.slice(), 1));
  geometry.setAttribute("aFlowTo", new THREE.BufferAttribute(initial.flow.slice(), 1));
  geometry.setAttribute("aRigFrom", new THREE.BufferAttribute(initial.rig.slice(), 1));
  geometry.setAttribute("aRigTo", new THREE.BufferAttribute(initial.rig.slice(), 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
  return geometry;
}

/**
 * Starts a morph toward `next`. If a morph is still running, the particles'
 * current blended positions become the new start, so a fast second click never
 * snaps the cloud.
 */
export function retarget(geometry: THREE.BufferGeometry, next: Sculpture, morph: number) {
  const attr = (name: string) => geometry.getAttribute(name) as THREE.BufferAttribute;
  const position = attr("position");
  const target = attr("aTarget");
  const seed = attr("aSeed").array as Float32Array;
  const from = position.array as Float32Array;
  const to = target.array as Float32Array;
  const count = seed.length;

  for (let i = 0; i < count; i += 1) {
    const t = blend(morph, seed[i]);
    for (let k = 0; k < 3; k += 1) {
      const j = i * 3 + k;
      from[j] = from[j] + (to[j] - from[j]) * t;
    }
  }
  to.set(next.positions);

  const pairs: [string, string, Float32Array][] = [
    ["aToneFrom", "aToneTo", next.tones],
    ["aFlowFrom", "aFlowTo", next.flow],
    ["aRigFrom", "aRigTo", next.rig],
  ];
  for (const [fromName, toName, values] of pairs) {
    const a = attr(fromName).array as Float32Array;
    const b = attr(toName).array as Float32Array;
    for (let i = 0; i < count; i += 1) {
      // Discrete values switch at the halfway point of each particle's own move.
      if (blend(morph, seed[i]) >= 0.5) a[i] = b[i];
    }
    b.set(values);
    attr(fromName).needsUpdate = true;
    attr(toName).needsUpdate = true;
  }
  position.needsUpdate = true;
  target.needsUpdate = true;
}

/** CPU copy of the vertex shader's per-particle easing. */
export function blend(morph: number, seed: number): number {
  const m = Math.min(1, Math.max(0, (morph - seed * 0.3) / 0.7));
  return m * m * m * (m * (m * 6 - 15) + 10);
}
