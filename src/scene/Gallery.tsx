import { useEffect, useMemo, useRef, useState, type JSX, type MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ExhibitSlug } from "../data/portfolio";
import type { ScreenPoint } from "./anchor";
import { Architecture, ROOM } from "./Architecture";
import { Effects } from "./Effects";
import { motionSettings } from "./motion";
import { createParticleGeometry, createParticleMaterial, retarget } from "./particles";
import { buildSculpture, particleCount, type Sculpture } from "./sculptures";

export type GalleryProps = {
  slug: ExhibitSlug;
  reducedMotion: boolean;
  /** True while a case study or the profile covers the right side of the stage. */
  dimmed: boolean;
  /** Normalized pointer, -1..1 on both axes. Read every frame; never triggers a render. */
  pointer: MutableRefObject<{ x: number; y: number }>;
  onAnchor: (point: ScreenPoint) => void;
};

const CAMERA = { position: [0, 1.3, 6.8] as [number, number, number], fov: 38, near: 0.1, far: 40 };
const LOOK_Y = 1.7;

/** Where the HUD callout line meets each sculpture, in sculpture space. */
const ANCHORS: Record<ExhibitSlug, [number, number, number]> = {
  "morning-briefing": [0.5, 0.42, 0.1],
  speakwell: [0.3, 0.27, 0.1],
  repcounter: [0.25, 0.36, 0.02],
  "trust-boundary": [0.4, 0.4, 0.18],
};

function isLowPower() {
  if (typeof window === "undefined") return false;
  const narrow = window.innerWidth < 768;
  const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  return narrow || coarse;
}

export function Gallery(props: GalleryProps): JSX.Element {
  const [lowPower] = useState(isLowPower);
  return (
    <div className="absolute inset-0" data-testid="gallery-canvas">
      <Canvas
        dpr={[1, lowPower ? 1.5 : 1.75]}
        camera={CAMERA}
        gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor("#060708", 1);
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={["#060708"]} />
        <fog attach="fog" args={["#060708", 7, 17]} />
        <Stage {...props} lowPower={lowPower} />
      </Canvas>
    </div>
  );
}

function Stage({
  slug,
  reducedMotion,
  dimmed,
  pointer,
  onAnchor,
  lowPower,
}: GalleryProps & { lowPower: boolean }) {
  const dim = useRef(dimmed ? 0 : 1);
  const settings = motionSettings(reducedMotion);

  useFrame((_, delta) => {
    const goal = dimmed ? 0 : 1;
    dim.current += (goal - dim.current) * (1 - Math.exp(-delta * 4));
  });

  return (
    <>
      <ambientLight intensity={0.05} />
      <hemisphereLight args={["#1c222b", "#000000", 0.35]} />
      <spotLight
        position={[0, ROOM.canopyY - 0.1, 0]}
        angle={0.5}
        penumbra={0.75}
        intensity={60}
        distance={0}
        decay={2}
        color="#e4eaf3"
      />
      <directionalLight position={[-6, 4, -1]} intensity={0.18} color="#8fa3bd" />
      <CameraRig pointer={pointer} parallax={settings.parallax} dimmed={dimmed} />
      <Architecture lowPower={lowPower} dim={dim} still={reducedMotion} />
      <ParticleSculpture slug={slug} reducedMotion={reducedMotion} dim={dim} onAnchor={onAnchor} />
      <Effects lowPower={lowPower} still={reducedMotion} />
    </>
  );
}

function CameraRig({
  pointer,
  parallax,
  dimmed,
}: {
  pointer: MutableRefObject<{ x: number; y: number }>;
  parallax: number;
  dimmed: boolean;
}) {
  const look = useMemo(() => new THREE.Vector3(0, LOOK_Y, 0), []);
  const pan = useRef(0);
  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const k = 1 - Math.exp(-delta * 3.2);
    // With a drawer open on a wide screen, slide the view so the sculpture sits in the uncovered left part.
    const wide = state.size.width >= 768;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2));
    // On portrait screens, back away until about 3 m of the room fits across.
    const distance = Math.max(CAMERA.position[2], 1.5 / (tanHalf * camera.aspect));
    camera.position.z += (distance - camera.position.z) * k;
    const halfWidth = distance * tanHalf * camera.aspect;
    const goalPan = dimmed && wide ? halfWidth * 0.42 : 0;
    pan.current += (goalPan - pan.current) * (1 - Math.exp(-delta * 2.6));

    const x = pan.current + pointer.current.x * 0.38 * parallax;
    const y = CAMERA.position[1] + pointer.current.y * 0.14 * parallax;
    camera.position.x += (x - camera.position.x) * k;
    camera.position.y += (y - camera.position.y) * k;
    look.set(pan.current + pointer.current.x * 0.08 * parallax, LOOK_Y, 0);
    camera.lookAt(look);
  });
  return null;
}

function ParticleSculpture({
  slug,
  reducedMotion,
  dim,
  onAnchor,
}: {
  slug: ExhibitSlug;
  reducedMotion: boolean;
  dim: MutableRefObject<number>;
  onAnchor: (point: ScreenPoint) => void;
}) {
  const [count, setCount] = useState(() => particleCount(window.innerWidth));
  const cache = useMemo(() => new Map<ExhibitSlug, Sculpture>(), [count]);
  const sculpture = (which: ExhibitSlug) => {
    let hit = cache.get(which);
    if (!hit) {
      hit = buildSculpture(which, count);
      cache.set(which, hit);
    }
    return hit;
  };

  // Rebuilt only when the particle budget changes; slug changes morph the existing buffers.
  const geometry = useMemo(() => createParticleGeometry(sculpture(slug)), [count]);
  const material = useMemo(() => createParticleMaterial(), []);
  const shown = useRef<{ slug: ExhibitSlug; geometry: THREE.BufferGeometry }>({ slug, geometry });
  const group = useRef<THREE.Group>(null);
  const anchorLocal = useMemo(() => new THREE.Vector3(), []);
  const time = useRef(0);
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const anchorRef = useRef(onAnchor);
  anchorRef.current = onAnchor;

  useEffect(() => {
    const onResize = () => setCount(particleCount(window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (shown.current.geometry !== geometry) {
      shown.current = { slug, geometry };
      material.uniforms.uMorph.value = 1;
      return;
    }
    if (shown.current.slug === slug) return;
    retarget(geometry, sculpture(slug), material.uniforms.uMorph.value);
    material.uniforms.uMorph.value = 0;
    shown.current = { slug, geometry };
  }, [slug, geometry, material]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const reduced = reducedRef.current;
    const settings = motionSettings(reduced);
    const u = material.uniforms;
    const duration = reduced ? 0.35 : 1.9;
    if (u.uMorph.value < 1) u.uMorph.value = Math.min(1, u.uMorph.value + delta / duration);
    if (!reduced) time.current += delta;
    u.uTime.value = time.current;
    u.uTurbulence.value = settings.turbulence;
    u.uPixelRatio.value = state.gl.getPixelRatio();
    u.uDim.value = 0.38 + dim.current * 0.62;
    // One curl every 2.8 s: arm straight → bent → straight.
    u.uCurl.value = reduced ? 1.2 : 1.15 - 1.15 * Math.cos((time.current * Math.PI * 2) / 2.8);

    const g = group.current;
    if (!g) return;
    g.rotation.y = reduced ? -0.12 : -0.12 + Math.sin(time.current * 0.16) * 0.22;
    g.updateMatrixWorld();
    anchorLocal.set(...ANCHORS[shown.current.slug]).applyMatrix4(g.matrixWorld).project(state.camera);
    anchorRef.current({
      x: (anchorLocal.x * 0.5 + 0.5) * state.size.width,
      y: (-anchorLocal.y * 0.5 + 0.5) * state.size.height,
    });
  });

  return (
    <group ref={group} position={[0, ROOM.sculptureY, 0]}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
