import * as THREE from "three";

export function createParticleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uMorph: { value: 1 },
      uTime: { value: 0 },
      uTurbulence: { value: 1 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: `
      attribute vec3 aTarget;
      attribute float aFromBreach;
      attribute float aToBreach;
      uniform float uMorph;
      uniform float uTime;
      uniform float uTurbulence;
      uniform float uPixelRatio;
      varying float vBreach;
      void main() {
        float t = uMorph * uMorph * (3.0 - 2.0 * uMorph);
        vec3 pos = mix(position, aTarget, t);
        float scatter = (1.0 - t) * t * 4.0 * uTurbulence;
        pos.x += sin(position.y * 9.0 + uTime * 1.7) * 0.12 * scatter;
        pos.y += cos(position.z * 8.0 + uTime * 1.3) * 0.12 * scatter;
        pos.z += sin(position.x * 7.0 + uTime) * 0.12 * scatter;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        float depth = max(-mv.z, 0.35);
        gl_PointSize = min(12.0, max(1.4, 18.0 * uPixelRatio / depth));
        vBreach = mix(aFromBreach, aToBreach, t);
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying float vBreach;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = dot(p, p);
        if (d > 1.0) discard;
        float alpha = smoothstep(1.0, 0.15, d);
        vec3 silver = vec3(0.843, 0.867, 0.902);
        vec3 breach = vec3(0.769, 0.361, 0.290);
        gl_FragColor = vec4(mix(silver, breach, vBreach), alpha * 0.92);
      }
    `,
  });
}

export function recenter(source: Float32Array): Float32Array {
  const count = source.length / 3;
  let x = 0;
  let y = 0;
  let z = 0;
  for (let i = 0; i < count; i += 1) {
    x += source[i * 3];
    y += source[i * 3 + 1];
    z += source[i * 3 + 2];
  }
  x /= count;
  y /= count;
  z /= count;
  const out = new Float32Array(source.length);
  for (let i = 0; i < count; i += 1) {
    out[i * 3] = source[i * 3] - x;
    out[i * 3 + 1] = source[i * 3 + 1] - y;
    out[i * 3 + 2] = source[i * 3 + 2] - z;
  }
  return out;
}

export function breachFlags(source: Float32Array): Float32Array {
  const count = source.length / 3;
  const out = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    out[i] = source[i * 3] > 0.35 && source[i * 3 + 1] > 0 ? 1 : 0;
  }
  return out;
}
