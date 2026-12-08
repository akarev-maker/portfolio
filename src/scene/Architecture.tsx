import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshReflectorMaterial, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { brickSurface, concreteSurface, floorSurface, repeat } from "./textures";

RectAreaLightUniformsLib.init();

/** Shared measurements, in metres. The camera sits at z ≈ 6.8 looking at the plinth. */
export const ROOM = {
  backZ: -5.6,
  sideX: 4.3,
  depth: 8.6,
  canopyY: 3.15,
  canopySize: 2.5,
  plinthTop: 0.36,
  sculptureY: 1.4,
  planterTop: 0.46,
};

const WARM = new THREE.Color("#ffb36b");
const MOON = new THREE.Color("#8ea7c9");

type Dim = { current: number };

export function Architecture({ lowPower, dim, still }: { lowPower: boolean; dim: Dim; still: boolean }) {
  return (
    <group>
      <Environment />
      <ambientLight intensity={0.02} />
      <hemisphereLight args={["#1a2029", "#14110d", 0.4]} />
      <Moonlight shadows={!lowPower} />
      <Floor lowPower={lowPower} />
      <BackWall />
      <WindowWall />
      <BrickWall lowPower={lowPower} />
      <Planters lowPower={lowPower} />
      <Plinth />
      <Canopy dim={dim} still={still} shadows={!lowPower} />
      <LightCone dim={dim} />
      <Dust count={lowPower ? 380 : 900} still={still} />
    </group>
  );
}

/** A faint studio environment so glossy surfaces (floor, glass, brass) have something to reflect. */
function Environment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const texture = pmrem.fromScene(room, 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.08;
    room.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      texture.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Cool night light through the left window. Its shadows lay the mullion grid across the floor. */
function Moonlight({ shadows }: { shadows: boolean }) {
  const light = useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(0.5, 0, -1.2);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    cam.left = -7;
    cam.right = 7;
    cam.top = 6;
    cam.bottom = -6;
    cam.near = 1;
    cam.far = 30;
    cam.updateProjectionMatrix();
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.normalBias = 0.03;
    l.shadow.bias = -0.0004;
  }, []);
  return (
    <directionalLight
      ref={light}
      position={[-11, 6.5, -3.2]}
      intensity={2.2}
      color={MOON}
      castShadow={shadows}
    />
  );
}

function Floor({ lowPower }: { lowPower: boolean }) {
  const surface = useMemo(() => repeat(floorSurface(), 26 / 4.8, 26 / 4.8), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[26, 26]} />
      {lowPower ? (
        <meshStandardMaterial
          map={surface.map}
          roughness={0.62}
          metalness={0.1}
        />
      ) : (
        <MeshReflectorMaterial
          map={surface.map}
          roughnessMap={surface.roughnessMap}
          distortionMap={surface.distortion}
          distortion={0.18}
          resolution={768}
          blur={[220, 70]}
          mixBlur={0.9}
          mixStrength={3.2}
          mixContrast={1.1}
          mirror={0.75}
          depthScale={0}
          metalness={0.1}
          roughness={1}
          color="#ffffff"
        />
      )}
    </mesh>
  );
}

function BackWall() {
  const { backZ, sideX } = ROOM;
  const width = sideX * 2 + 1;
  const wall = useMemo(() => repeat(concreteSurface(), width / 1.2, 6 / 1.2), [width]);
  const pier = useMemo(() => repeat(concreteSurface(), 0.25, 5), []);
  const piers = useMemo(() => [-3.5, -2.1, -0.7, 0.7, 2.1, 3.5], []);
  return (
    <group>
      <mesh position={[0, 3, backZ]} receiveShadow>
        <planeGeometry args={[width, 6]} />
        <meshStandardMaterial {...wall} bumpScale={1.2} />
      </mesh>
      {piers.map((x) => (
        <mesh key={x} position={[x, 3, backZ + 0.11]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 6, 0.22]} />
          <meshStandardMaterial {...pier} bumpScale={1.2} />
        </mesh>
      ))}
    </group>
  );
}

/** The tall gridded window on the left, onto a night sky and a tree line. */
function WindowWall() {
  const { backZ, sideX, depth } = ROOM;
  const sideCenterZ = backZ + depth / 2;
  const glass = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vec3 low = vec3(0.012, 0.016, 0.022);
            vec3 high = vec3(0.045, 0.056, 0.074);
            vec3 sky = mix(low, high, smoothstep(0.1, 1.0, vUv.y));
            // Moon haze toward the back of the room.
            sky += vec3(0.05, 0.06, 0.075) * exp(-pow(length((vUv - vec2(0.18, 0.82)) * vec2(1.6, 1.0)) * 3.2, 2.0));
            float x = vUv.x * 40.0;
            float trees = 0.2 + 0.05 * sin(x * 0.9) + 0.03 * sin(x * 2.3 + 1.0) + 0.018 * sin(x * 5.7 + 2.0) + 0.01 * sin(x * 13.0);
            float mask = smoothstep(trees + 0.006, trees - 0.006, vUv.y);
            vec3 color = mix(sky, vec3(0.006, 0.008, 0.009), mask);
            gl_FragColor = vec4(color, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  const frames = useMemo(() => {
    const items: { position: [number, number, number]; size: [number, number, number] }[] = [];
    for (let z = backZ + 0.2; z <= backZ + depth - 0.3; z += 0.5) {
      items.push({ position: [-sideX + 0.06, 2.6, z], size: [0.09, 5.2, 0.045] });
    }
    for (let y = 0.45; y <= 5.2; y += 1.12) {
      items.push({ position: [-sideX + 0.06, y, sideCenterZ], size: [0.09, 0.05, depth] });
    }
    return items;
  }, [backZ, depth, sideX, sideCenterZ]);

  const skylight = useRef<THREE.RectAreaLight>(null);
  useLayoutEffect(() => {
    skylight.current?.lookAt(sideX, 2.6, sideCenterZ);
  }, [sideX, sideCenterZ]);

  return (
    <group>
      {/* The night sky through the glass, as a soft cool fill on the floor, planters and back wall */}
      <rectAreaLight
        ref={skylight}
        position={[-sideX + 0.02, 2.6, sideCenterZ]}
        width={depth}
        height={5.2}
        color={MOON}
        intensity={0.26}
      />
      <mesh position={[-sideX - 0.05, 2.6, sideCenterZ]} rotation={[0, Math.PI / 2, 0]} material={glass}>
        <planeGeometry args={[depth, 5.2]} />
      </mesh>
      {frames.map(({ position, size }) => (
        <mesh key={`${position.join()}|${size.join()}`} position={position} castShadow>
          <boxGeometry args={size} />
          <meshStandardMaterial color="#0b0c0e" roughness={0.45} metalness={0.75} />
        </mesh>
      ))}
      {/* Sill and head so the window sits in a wall */}
      <mesh position={[-sideX + 0.02, 0.2, sideCenterZ]} receiveShadow>
        <boxGeometry args={[0.2, 0.4, depth]} />
        <meshStandardMaterial color="#0d0e10" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Right wall: dark brick between piers, warm uplights in the planter grazing it, glazing above. */
function BrickWall({ lowPower }: { lowPower: boolean }) {
  const { backZ, sideX, depth } = ROOM;
  const sideCenterZ = backZ + depth / 2;
  const wall = useMemo(() => repeat(brickSurface(), depth / 0.6, 6 / 0.6), [depth]);
  const pierBrick = useMemo(() => repeat(brickSurface(), 0.4, 10), []);
  const piers = useMemo(() => {
    const items: number[] = [];
    for (let z = backZ + 0.75; z <= backZ + depth - 0.8; z += 1.55) items.push(z);
    return items;
  }, [backZ, depth]);

  return (
    <group>
      <mesh position={[sideX, 3, sideCenterZ]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[depth, 6]} />
        <meshStandardMaterial {...wall} bumpScale={2.2} />
      </mesh>
      {piers.map((z) => (
        <mesh key={z} position={[sideX - 0.12, 3, z]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 6, 0.26]} />
          <meshStandardMaterial {...pierBrick} bumpScale={2.2} />
        </mesh>
      ))}
      {/* Clerestory glazing between the piers, above the lit brick */}
      {piers.slice(0, -1).map((z, index) => (
        <group key={`glass-${z}`} position={[sideX - 0.04, 3.95, (z + piers[index + 1]) / 2]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh>
            <planeGeometry args={[1.24, 2]} />
            <meshStandardMaterial color="#05070a" roughness={0.06} metalness={0.9} />
          </mesh>
          {[-0.31, 0, 0.31].map((x) => (
            <mesh key={x} position={[x, 0, 0.02]}>
              <boxGeometry args={[0.03, 2, 0.03]} />
              <meshStandardMaterial color="#0b0c0e" roughness={0.5} metalness={0.7} />
            </mesh>
          ))}
          {[-1, -0.33, 0.33, 1].map((y) => (
            <mesh key={y} position={[0, y, 0.02]}>
              <boxGeometry args={[1.24, 0.03, 0.03]} />
              <meshStandardMaterial color="#0b0c0e" roughness={0.5} metalness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Uplights: one per bay, each a visible fixture and a real spot that lights the brick */}
      {piers.slice(0, -1).map((z, index) => (
        <Uplight
          key={`up-${z}`}
          position={[sideX - 0.38, ROOM.planterTop, (z + piers[index + 1]) / 2]}
          aim={[sideX, 2.6, (z + piers[index + 1]) / 2]}
          intensity={index === 1 ? 26 : 20}
          enabled={!lowPower || index % 2 === 0}
        />
      ))}
    </group>
  );
}

/** A brass ground uplight: the fixture, its lens glow, and the spot it throws. */
function Uplight({
  position,
  aim,
  intensity,
  enabled = true,
  angle = 0.5,
  glow: glowStrength = 0.9,
}: {
  position: [number, number, number];
  aim: [number, number, number];
  intensity: number;
  enabled?: boolean;
  angle?: number;
  /** Strength of the visible halo above the lens. */
  glow?: number;
}) {
  const light = useRef<THREE.SpotLight>(null);
  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(...aim);
    l.target.updateMatrixWorld();
  }, [aim]);
  const glow = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        uniforms: { uStrength: { value: glowStrength } },
        fragmentShader: /* glsl */ `
          uniform float uStrength;
          varying vec2 vUv;
          void main() {
            float d = length(vUv - 0.5) * 2.0;
            gl_FragColor = vec4(vec3(1.0, 0.72, 0.45), exp(-d * d * 8.0) * uStrength);
          }
        `,
      }),
    [glowStrength],
  );
  return (
    <group>
      <group position={position}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.035, 0.04, 0.05, 20]} />
          <meshStandardMaterial color="#6b5233" roughness={0.35} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.027, 20]} />
          <meshBasicMaterial color="#ffe2bd" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.09, 0]} material={glow}>
          <planeGeometry args={[0.22, 0.22]} />
        </mesh>
      </group>
      {enabled && (
        <spotLight
          ref={light}
          position={[position[0], position[1] + 0.06, position[2]]}
          color={WARM}
          intensity={intensity}
          angle={angle}
          penumbra={0.85}
          distance={6}
          decay={2}
        />
      )}
    </group>
  );
}

function Planters({ lowPower }: { lowPower: boolean }) {
  const { backZ, sideX, planterTop } = ROOM;
  const concrete = useMemo(() => repeat(concreteSurface(), 4, 0.4), []);
  const beds = useMemo(
    () => [
      { x: sideX - 0.55, z0: backZ + 0.3, z1: backZ + 6.6 },
      { x: -sideX + 0.6, z0: backZ + 0.3, z1: backZ + 5.8 },
    ],
    [backZ, sideX],
  );

  return (
    <group>
      {beds.map((bed) => {
        const length = bed.z1 - bed.z0;
        const z = (bed.z0 + bed.z1) / 2;
        return (
          <group key={bed.x}>
            <mesh position={[bed.x, planterTop / 2, z]} castShadow receiveShadow>
              <boxGeometry args={[0.72, planterTop, length]} />
              <meshStandardMaterial {...concrete} bumpScale={1} color="#b8b8b8" />
            </mesh>
            {/* Soil, set just below the rim */}
            <mesh position={[bed.x, planterTop - 0.025, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[0.64, length - 0.08]} />
              <meshStandardMaterial color="#0a0806" roughness={1} />
            </mesh>
          </group>
        );
      })}
      <Grass beds={beds} count={lowPower ? 1400 : 3600} />
      {/* Low warm lights in the left bed graze the plants against the window */}
      {[backZ + 1.3, backZ + 3.3, backZ + 5.1].map((z, index) => (
        <Uplight
          key={z}
          position={[-sideX + 0.85, planterTop, z]}
          aim={[-sideX + 0.3, 1.6, z - 0.2]}
          intensity={1.1}
          angle={0.75}
          glow={0.18}
          enabled={!lowPower || index === 1}
        />
      ))}
    </group>
  );
}

/** Instanced grass blades: real geometry, so the uplights catch their edges and they cast into the light. */
function Grass({ beds, count }: { beds: { x: number; z0: number; z1: number }[]; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    const blade = new THREE.PlaneGeometry(0.016, 1, 1, 6);
    blade.translate(0, 0.5, 0);
    const p = blade.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i += 1) {
      const y = p.getY(i);
      p.setX(i, p.getX(i) * (1 - y * 0.92));
      p.setZ(i, y * y * 0.22);
    }
    blade.computeVertexNormals();
    return blade;
  }, []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    let a = 77;
    const rand = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let i = 0;
    const clumpsPerBed = Math.floor(count / beds.length / 18);
    for (const bed of beds) {
      for (let clump = 0; clump < clumpsPerBed; clump += 1) {
        const cz = bed.z0 + 0.1 + rand() * (bed.z1 - bed.z0 - 0.2);
        const cx = bed.x + (rand() - 0.5) * 0.4;
        const tall = 0.25 + rand() * 0.4;
        for (let b = 0; b < 18 && i < count; b += 1, i += 1) {
          dummy.position.set(cx + (rand() - 0.5) * 0.14, ROOM.planterTop - 0.03, cz + (rand() - 0.5) * 0.14);
          dummy.rotation.set((rand() - 0.5) * 0.5, rand() * Math.PI * 2, (rand() - 0.5) * 0.5);
          const h = tall * (0.55 + rand() * 0.6);
          dummy.scale.set(1 + rand(), h, 1);
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
          color.setHSL(0.24 + rand() * 0.06, 0.32 + rand() * 0.2, 0.16 + rand() * 0.12);
          m.setColorAt(i, color);
        }
      }
    }
    m.count = i;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [beds, count]);

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, count]} castShadow frustumCulled={false}>
      <meshStandardMaterial roughness={0.6} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

function Plinth() {
  const surface = useMemo(() => repeat(concreteSurface(), 2, 0.4), []);
  return (
    <group>
      <RoundedBox args={[2.5, 0.36, 1.75]} radius={0.018} smoothness={3} position={[0, 0.18, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...surface} bumpScale={0.5} color="#b4b7bd" roughness={0.6} metalness={0.15} />
      </RoundedBox>
    </group>
  );
}

const pointGlow = /* glsl */ `
  varying float vBright;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0) discard;
    gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * vBright, exp(-d * 5.0));
  }
`;

/** The suspended light: a soft area light over the plinth, a shadowing spot, and its emitters and filaments. */
function Canopy({ dim, still, shadows }: { dim: Dim; still: boolean; shadows: boolean }) {
  const { canopyY, canopySize } = ROOM;
  const area = useRef<THREE.RectAreaLight>(null);
  const spot = useRef<THREE.SpotLight>(null);

  const { emitters, filaments, emitterMaterial } = useMemo(() => {
    let a = 23;
    const rand = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const n = 20;
    const pts: number[] = [];
    const bright: number[] = [];
    const lines: number[] = [];
    const lineColors: number[] = [];
    const half = canopySize / 2 - 0.12;
    for (let ix = 0; ix < n; ix += 1) {
      for (let iz = 0; iz < n; iz += 1) {
        const x = -half + (ix / (n - 1)) * half * 2;
        const z = -half + (iz / (n - 1)) * half * 2;
        const y = canopyY - 0.065;
        pts.push(x, y, z);
        bright.push(0.5 + rand() * 0.7);
        if (rand() > 0.3) continue;
        const r = Math.hypot(x, z);
        let length = 0.15 + Math.pow(rand(), 2.2) * 1.05;
        const floor = r < 0.8 ? 2.4 : 1.9;
        length = Math.min(length, y - floor);
        const end = y - length;
        const mid = y - length * 0.62;
        const peak = 0.22 + rand() * 0.38;
        lines.push(x, y, z, x, mid, z, x, mid, z, x, end, z);
        lineColors.push(0.06, 0.07, 0.08, peak, peak * 1.03, peak * 1.08, peak, peak * 1.03, peak * 1.08, 0, 0, 0);
        pts.push(x, end + 0.04, z);
        bright.push(0.9 + rand() * 0.8);
      }
    }
    const emitterGeometry = new THREE.BufferGeometry();
    emitterGeometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    emitterGeometry.setAttribute("aBright", new THREE.Float32BufferAttribute(bright, 1));
    const filamentGeometry = new THREE.BufferGeometry();
    filamentGeometry.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
    filamentGeometry.setAttribute("color", new THREE.Float32BufferAttribute(lineColors, 3));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPixelRatio: { value: 1 }, uTime: { value: 0 }, uDim: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aBright;
        uniform float uPixelRatio;
        uniform float uTime;
        uniform float uDim;
        varying float vBright;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float flicker = 0.85 + 0.15 * sin(uTime * 1.3 + position.x * 17.0 + position.z * 11.0);
          vBright = aBright * flicker * uDim;
          gl_PointSize = 22.0 * uPixelRatio / -mv.z;
        }
      `,
      fragmentShader: pointGlow,
    });
    return { emitters: emitterGeometry, filaments: filamentGeometry, emitterMaterial: material };
  }, [canopyY, canopySize]);

  useLayoutEffect(() => {
    area.current?.lookAt(0, 0, 0);
    const s = spot.current;
    if (s) {
      s.target.position.set(0, 0, 0);
      s.target.updateMatrixWorld();
      s.shadow.mapSize.set(1024, 1024);
      s.shadow.bias = -0.0005;
      s.shadow.normalBias = 0.02;
    }
  }, []);

  const filamentMaterial = useRef<THREE.LineBasicMaterial>(null);
  useFrame((state, delta) => {
    if (!still) emitterMaterial.uniforms.uTime.value += delta;
    emitterMaterial.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    emitterMaterial.uniforms.uDim.value = 0.55 + dim.current * 0.45;
    if (filamentMaterial.current) filamentMaterial.current.opacity = 0.45 + dim.current * 0.55;
    if (area.current) area.current.intensity = 3.2 * (0.5 + dim.current * 0.5);
    if (spot.current) spot.current.intensity = 95 * (0.5 + dim.current * 0.5);
  });

  return (
    <group>
      {/* Housing: a shallow dark-metal box with a lit underside */}
      <RoundedBox args={[canopySize + 0.08, 0.13, canopySize + 0.08]} radius={0.012} smoothness={2} position={[0, canopyY + 0.0, 0]}>
        <meshStandardMaterial color="#121418" roughness={0.38} metalness={0.85} />
      </RoundedBox>
      <mesh position={[0, canopyY - 0.066, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[canopySize - 0.04, canopySize - 0.04]} />
        <meshBasicMaterial color="#14171c" />
      </mesh>
      <rectAreaLight
        ref={area}
        position={[0, canopyY - 0.08, 0]}
        width={canopySize - 0.2}
        height={canopySize - 0.2}
        color="#dfe7f2"
        intensity={3.2}
      />
      <spotLight
        ref={spot}
        position={[0, canopyY - 0.1, 0]}
        angle={0.7}
        penumbra={0.8}
        intensity={38}
        distance={0}
        decay={2}
        color="#e4eaf3"
        castShadow={shadows}
      />
      <lineSegments geometry={filaments}>
        <lineBasicMaterial ref={filamentMaterial} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </lineSegments>
      <points geometry={emitters} material={emitterMaterial} />
    </group>
  );
}

/** A faint volume of light between the canopy and the plinth. */
function LightCone({ dim }: { dim: Dim }) {
  const height = ROOM.canopyY - ROOM.plinthTop;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uDim: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying float vHeight;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = mv.xyz;
            vNormalView = normalize(normalMatrix * normal);
            vHeight = uv.y;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uDim;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying float vHeight;
          void main() {
            float facing = abs(dot(normalize(vNormalView), normalize(-vViewPos)));
            float body = pow(facing, 2.6);
            float fade = smoothstep(0.0, 0.35, vHeight) * (0.35 + 0.65 * vHeight);
            gl_FragColor = vec4(vec3(0.7, 0.76, 0.86), body * fade * 0.022 * uDim);
          }
        `,
      }),
    [],
  );
  useFrame(() => {
    material.uniforms.uDim.value = 0.4 + dim.current * 0.6;
  });
  return (
    <mesh position={[0, ROOM.plinthTop + height / 2, 0]} material={material}>
      <cylinderGeometry args={[1.08, 0.98, height, 64, 1, true]} />
    </mesh>
  );
}

function Dust({ count, still }: { count: number; still: boolean }) {
  const { geometry, material } = useMemo(() => {
    let a = 99;
    const rand = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const nearCone = i < count * 0.45;
      const r = nearCone ? Math.sqrt(rand()) * 1.5 : 0;
      const angle = rand() * Math.PI * 2;
      positions[i * 3] = nearCone ? Math.cos(angle) * r : (rand() - 0.5) * 8;
      positions[i * 3 + 1] = 0.3 + rand() * 3.4;
      positions[i * 3 + 2] = nearCone ? Math.sin(angle) * r : ROOM.backZ + rand() * 9;
      seeds[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, -1), 10);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vBright;
        void main() {
          vec3 p = position;
          float t = uTime * (0.05 + aSeed * 0.05);
          p.x += sin(t + aSeed * 31.0) * 0.25;
          p.y += sin(t * 0.7 + aSeed * 17.0) * 0.18;
          p.z += cos(t * 0.8 + aSeed * 23.0) * 0.25;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float inLight = smoothstep(1.6, 0.5, length(p.xz)) * step(0.4, p.y);
          float twinkle = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed) + aSeed * 50.0);
          vBright = (0.05 + inLight * 0.3) * twinkle;
          gl_PointSize = (4.0 + aSeed * 6.0) * uPixelRatio / -mv.z;
        }
      `,
      fragmentShader: pointGlow,
    });
    return { geometry: g, material: m };
  }, [count]);

  useFrame((state, delta) => {
    if (!still) material.uniforms.uTime.value += delta;
    material.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
  });

  return <points geometry={geometry} material={material} />;
}
