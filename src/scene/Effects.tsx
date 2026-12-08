import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/** Vignette and a faint film grain, applied after tone mapping. */
const FinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.022 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    varying vec2 vUv;
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 p = (vUv - 0.5) * vec2(1.0, 1.18);
      float vignette = smoothstep(0.92, 0.22, length(p));
      color.rgb *= mix(0.38, 1.0, vignette);
      float grain = hash(vUv * 1000.0 + fract(uTime) * 100.0) - 0.5;
      color.rgb += grain * uGrain;
      gl_FragColor = color;
    }
  `,
};

/**
 * Takes over rendering (useFrame priority 1): scene → bloom → tone mapping and
 * sRGB (OutputPass) → vignette and grain.
 */
export function Effects({ lowPower, still }: { lowPower: boolean; still: boolean }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  const pipeline = useMemo(() => {
    // No MSAA samples: a multisampled target dropped every transparent draw (particles, light washes).
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const composer = new EffectComposer(gl, target);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), lowPower ? 0.42 : 0.5, 0.5, 0.82);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const finish = new ShaderPass(FinishShader);
    composer.addPass(finish);
    return { composer, finish };
  }, [gl, scene, camera, lowPower]);

  useEffect(() => {
    pipeline.composer.setPixelRatio(gl.getPixelRatio());
    pipeline.composer.setSize(size.width, size.height);
  }, [pipeline, gl, size.width, size.height]);

  useEffect(() => () => pipeline.composer.dispose(), [pipeline]);

  useFrame((state, delta) => {
    if (!still) pipeline.finish.uniforms.uTime.value = state.clock.elapsedTime;
    pipeline.composer.render(delta);
  }, 1);

  return null;
}
