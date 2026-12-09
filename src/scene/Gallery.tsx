import { useEffect, useMemo, useRef, useState, type JSX, type MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { exhibits, type ExhibitSlug } from "../data/portfolio";
import type { ScreenPoint } from "./anchor";
import { Architecture, ROOM } from "./Architecture";
import { Effects } from "./Effects";
import { motionSettings } from "./motion";
import { createParticleGeometry, createParticleMaterial, retargetFromCurrent, setPair } from "./particles";
import { buildSculpture, particleCount, type Sculpture } from "./sculptures";
import type { StageMotion } from "./stageMotion";

export type GalleryProps = {
  /** Continuous exhibit position shared with the wheel, touch and keyboard handlers. */
  motion: StageMotion;
  reducedMotion: boolean;
  /** True while a case study or the profile covers the right side of the stage. */
  dimmed: boolean;
  /** Normalized pointer, -1..1 on both axes. Read every frame; never triggers a render. */
  pointer: MutableRefObject<{ x: number; y: number }>;
  onAnchor: (point: ScreenPoint) => void;
};

const ORDER: ExhibitSlug[] = exhibits.map((exhibit) => exhibit.slug);
const CAMERA = { position: [0, 1.3, 6.8] as [number, number, number], fov: 38, near: 0.1, far: 40 };
const LOOK_Y = 1.7;

/** Where the HUD callout line meets each sculpture, in sculpture space. */
const ANCHORS: Record<ExhibitSlug, THREE.Vector3> = {
  "morning-briefing": new THREE.Vector3(0.34, 0.46, 0.04),
  speakwell: new THREE.Vector3(0.12, 0.5, 0.1),
  repcounter: new THREE.Vector3(0.2, 0.4, -0.08),
  "trust-boundary": new THREE.Vector3(0.4, 0.4, 0.18),
};

/** Colour of the light each sculpture throws on the plinth and floor. */
const GLOW: Record<ExhibitSlug, THREE.Color> = {
  "morning-briefing": new THREE.Color("#dfe6f2"),
  speakwell: new THREE.Color("#e6e0d6"),
  repcounter: new THREE.Color("#dde4ee"),
  "trust-boundary": new THREE.Color("#f0b4a0"),
};

/** 1 while a sculpture is whole, 0 while it is apart: the callout line fades out between exhibits. */
function presence(t: number) {
  const x = Math.min(1, Math.max(0, (Math.min(t, 1 - t) - 0.04) / 0.14));
  return 1 - x * x * (3 - 2 * x);
}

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
        shadows={lowPower ? false : { type: THREE.PCFShadowMap }}
        gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor("#050506", 1);
          gl.toneMappingExposure = 1.1;
        }}
      >
        <color attach="background" args={["#050506"]} />
        <fog attach="fog" args={["#060709", 11, 26]} />
        <Stage {...props} lowPower={lowPower} />
      </Canvas>
    </div>
  );
}

/** How far the stage is between exhibits (0 whole, 1 fully apart) and which way it is travelling. */
type Transit = { amount: number; dir: number };

function Stage({ motion, reducedMotion, dimmed, pointer, onAnchor, lowPower }: GalleryProps & { lowPower: boolean }) {
  const dim = useRef(dimmed ? 0 : 1);
  const transit = useRef<Transit>({ amount: 0, dir: 0 });
  const settings = motionSettings(reducedMotion);

  useFrame((_, delta) => {
    const goal = dimmed ? 0 : 1;
    dim.current += (goal - dim.current) * (1 - Math.exp(-delta * 4));
  });

  return (
    <>
      <CameraRig pointer={pointer} parallax={settings.parallax} dimmed={dimmed} transit={transit} />
      <Architecture lowPower={lowPower} dim={dim} still={reducedMotion} />
      <ParticleSculpture motion={motion} reducedMotion={reducedMotion} dim={dim} onAnchor={onAnchor} transit={transit} />
      <Effects lowPower={lowPower} still={reducedMotion} />
    </>
  );
}

function CameraRig({
  pointer,
  parallax,
  dimmed,
  transit,
}: {
  pointer: MutableRefObject<{ x: number; y: number }>;
  parallax: number;
  dimmed: boolean;
  transit: MutableRefObject<Transit>;
}) {
  const look = useMemo(() => new THREE.Vector3(0, LOOK_Y, 0), []);
  const pan = useRef(0);
  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const k = 1 - Math.exp(-delta * 3.2);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2));
    // On portrait screens, back away until about 3 m of the room fits across.
    const distance = Math.max(CAMERA.position[2], 1.5 / (tanHalf * camera.aspect));
    // With a drawer open on a wide screen, slide the view so the sculpture sits in the uncovered left part.
    const wide = state.size.width >= 768;
    const halfWidth = distance * tanHalf * camera.aspect;
    const goalPan = dimmed && wide ? halfWidth * 0.42 : 0;
    pan.current += (goalPan - pan.current) * (1 - Math.exp(-delta * 2.6));

    // Between exhibits the camera eases back, rises a little and swings around the plinth in the
    // direction of travel, then pushes in on the new piece as it forms. The room parallaxes past.
    const a = transit.current.amount * parallax;
    const swing = 0.11 * a * transit.current.dir;
    const reach = distance + 0.65 * a;
    const x = pan.current + pointer.current.x * 0.38 * parallax + Math.sin(swing) * reach;
    const y = CAMERA.position[1] + pointer.current.y * 0.14 * parallax + 0.22 * a;
    camera.position.x += (x - camera.position.x) * k;
    camera.position.y += (y - camera.position.y) * k;
    camera.position.z += (reach * Math.cos(swing) - camera.position.z) * k;
    look.set(pan.current + pointer.current.x * 0.08 * parallax, LOOK_Y, 0);
    camera.lookAt(look);
  });
  return null;
}

function ParticleSculpture({
  motion,
  reducedMotion,
  dim,
  onAnchor,
  transit,
}: {
  motion: StageMotion;
  reducedMotion: boolean;
  dim: MutableRefObject<number>;
  onAnchor: (point: ScreenPoint) => void;
  transit: MutableRefObject<Transit>;
}) {
  const [count, setCount] = useState(() => particleCount(window.innerWidth));
  const sculptures = useMemo(() => {
    const cache = new Map<number, Sculpture>();
    return (index: number) => {
      let hit = cache.get(index);
      if (!hit) {
        hit = buildSculpture(ORDER[index], count);
        cache.set(index, hit);
      }
      return hit;
    };
  }, [count]);

  const geometry = useMemo(
    () => createParticleGeometry(sculptures(Math.round(motion.state.pos))),
    // Rebuilt only when the particle budget changes; exhibits morph the existing buffers.
    [sculptures],
  );
  const material = useMemo(() => createParticleMaterial(), []);
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const pair = useRef<number | null>(null);
  const direct = useRef<{ to: number; t: number; anchorFrom: THREE.Vector3; glowFrom: THREE.Color } | null>(null);
  const scratch = useMemo(
    () => ({ anchor: new THREE.Vector3(), projected: new THREE.Vector3(), glow: new THREE.Color(), presence: 1 }),
    [],
  );
  const time = useRef(0);
  const fling = useRef(0);
  const heading = useRef(0);
  const locked = useRef(Math.round(motion.state.pos));
  const sweep = useRef(1);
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
    pair.current = null;
    direct.current = null;
  }, [geometry]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const reduced = reducedRef.current;
    const settings = motionSettings(reduced);
    const u = material.uniforms;
    const { state: m } = motion;
    const last = ORDER.length - 1;

    // A jump that skips exhibits morphs straight from the current cloud to the destination.
    if (!direct.current && Math.abs(m.goal - m.pos) > 1.01) {
      const to = Math.round(m.goal);
      retargetFromCurrent(geometry, sculptures(to), u.uMorph.value, settings.turbulence);
      direct.current = { to, t: 0, anchorFrom: scratch.anchor.clone(), glowFrom: scratch.glow.clone() };
      pair.current = null;
    }

    if (direct.current) {
      const jump = direct.current;
      jump.t = Math.min(1, jump.t + delta / (reduced ? 0.3 : 1.15));
      u.uMorph.value = jump.t;
      const s = jump.t * jump.t * (3 - 2 * jump.t);
      if (jump.t >= 0.5) scratch.anchor.copy(ANCHORS[ORDER[jump.to]]);
      else scratch.anchor.copy(jump.anchorFrom);
      scratch.glow.copy(jump.glowFrom).lerp(GLOW[ORDER[jump.to]], s);
      scratch.presence = presence(jump.t);
      transit.current.dir = Math.sign(jump.to - locked.current) || transit.current.dir;
      if (jump.t >= 0.97 && locked.current !== jump.to) {
        locked.current = jump.to;
        sweep.current = 0;
      }
      if (jump.t >= 1) {
        m.pos = jump.to;
        m.vel = 0;
        direct.current = null;
      }
    } else {
      motion.advance(delta, reduced);
      const lo = Math.min(Math.max(Math.floor(m.pos), 0), last - 1);
      const t = Math.min(1, Math.max(0, m.pos - lo));
      if (pair.current !== lo) {
        setPair(geometry, sculptures(lo), sculptures(lo + 1));
        pair.current = lo;
      }
      u.uMorph.value = t;
      const s = t * t * (3 - 2 * t);
      scratch.anchor.copy(ANCHORS[ORDER[t < 0.5 ? lo : lo + 1]]);
      scratch.glow.copy(GLOW[ORDER[lo]]).lerp(GLOW[ORDER[lo + 1]], s);
      scratch.presence = presence(t);
      // The moment a sculpture is whole again, light runs up it.
      const nearest = Math.round(m.pos);
      if (Math.abs(m.pos - nearest) < 0.035 && nearest !== locked.current) {
        locked.current = nearest;
        sweep.current = 0;
      }
      if (Math.abs(m.vel) > 0.05) heading.current = Math.sign(m.vel);
      transit.current.dir += (heading.current - transit.current.dir) * (1 - Math.exp(-delta * 3));
    }

    // A hard flick (several exhibits a second) throws the dust wider and spins it faster.
    // It rises quickly and fades slowly, so the flourish lasts through the transition.
    const speed = direct.current ? 1.6 : Math.abs(m.vel);
    const flingGoal = Math.min(1, Math.max(0, (speed - 0.9) / 2.6));
    const flingRate = flingGoal > fling.current ? 9 : 1.4;
    fling.current += (flingGoal - fling.current) * (1 - Math.exp(-delta * flingRate));
    u.uFling.value = reduced ? 0 : fling.current;
    sweep.current = Math.min(1, sweep.current + delta / 1.1);
    u.uSweep.value = reduced ? 1 : sweep.current;
    transit.current.amount = Math.sin(Math.PI * u.uMorph.value);

    if (!reduced) time.current += delta;
    u.uTime.value = time.current;
    u.uTurbulence.value = settings.turbulence;
    u.uPixelRatio.value = state.gl.getPixelRatio();
    u.uDim.value = 0.38 + dim.current * 0.62;
    // One curl every 2.8 s: arm straight, bent, straight.
    u.uCurl.value = reduced ? 1.3 : 1.2 - 1.2 * Math.cos((time.current * Math.PI * 2) / 2.8);

    if (light.current) {
      light.current.color.copy(scratch.glow);
      light.current.intensity = 2.6 * (0.45 + dim.current * 0.55);
    }

    const g = group.current;
    if (!g) return;
    g.rotation.y = reduced ? -0.12 : -0.12 + Math.sin(time.current * 0.16) * 0.22;
    g.updateMatrixWorld();
    scratch.projected.copy(scratch.anchor).applyMatrix4(g.matrixWorld).project(state.camera);
    anchorRef.current({
      x: (scratch.projected.x * 0.5 + 0.5) * state.size.width,
      y: (-scratch.projected.y * 0.5 + 0.5) * state.size.height,
      presence: scratch.presence,
    });
  });

  return (
    <>
      <group ref={group} position={[0, ROOM.sculptureY, 0]}>
        <points geometry={geometry} material={material} frustumCulled={false} />
      </group>
      {/* The sculpture's own light: it falls on the plinth top and the floor around it. */}
      <pointLight ref={light} position={[0, ROOM.sculptureY - 0.35, 0.15]} distance={4.5} decay={2} intensity={2.6} />
    </>
  );
}
