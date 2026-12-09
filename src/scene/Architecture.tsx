import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshReflectorMaterial, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { plasterSurface, repeat, stoneSurface } from "./textures";

RectAreaLightUniformsLib.init();

/** Shared measurements, in metres. The camera sits at z ≈ 6.8 looking at the plinth. */
export const ROOM = {
  backZ: -5.6,
  sideX: 4.3,
  depth: 8.6,
  ceilingY: 5.3,
  canopyY: 3.15,
  canopySize: 2.5,
  plinthTop: 0.36,
  sculptureY: 1.4,
};

const MOON = new THREE.Color("#8ea7c9");
const PIN = new THREE.Color("#ffd6a3");

type Dim = { current: number };

export function Architecture({ lowPower, dim, still }: { lowPower: boolean; dim: Dim; still: boolean }) {
  return (
    <group>
      <Environment />
      <ambientLight intensity={0.02} />
      <hemisphereLight args={["#1a2029", "#14110d", 0.4]} />
      <Moonlight shadows={!lowPower} />
      <Floor lowPower={lowPower} />
      <Walls />
      <WindowWall />
      <WallWashers lowPower={lowPower} />
      <GlassPlinth lowPower={lowPower} />
      {VITRINES.map((vitrine) => (
        <Vitrine key={vitrine.relic} {...vitrine} light={!lowPower || vitrine.z > -2} />
      ))}
      <Canopy dim={dim} still={still} />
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

/** Honed dark stone in large slabs, with soft, broken reflections. */
function Floor({ lowPower }: { lowPower: boolean }) {
  const surface = useMemo(() => repeat(stoneSurface(), 26 / 3.2, 26 / 3.2), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[26, 26]} />
      {lowPower ? (
        <meshStandardMaterial map={surface.map} roughness={0.6} metalness={0.1} />
      ) : (
        <MeshReflectorMaterial
          map={surface.map}
          roughnessMap={surface.roughnessMap}
          distortionMap={surface.distortion}
          distortion={0.12}
          resolution={768}
          blur={[320, 100]}
          mixBlur={1}
          mixStrength={2.4}
          mixContrast={1.05}
          mirror={0.6}
          depthScale={0}
          metalness={0.1}
          roughness={1}
          color="#ffffff"
        />
      )}
    </mesh>
  );
}

/** Charcoal plaster on the back and right walls, a black shadow gap at the floor, a dark ceiling. */
function Walls() {
  const { backZ, sideX, depth, ceilingY } = ROOM;
  const backWidth = sideX * 2;
  const sideCenterZ = backZ + depth / 2;
  const back = useMemo(() => repeat(plasterSurface(), backWidth / 2.4, 1), [backWidth]);
  const side = useMemo(() => repeat(plasterSurface(), depth / 2.4, 1), [depth]);
  const gap = <meshBasicMaterial color="#020203" />;
  return (
    <group>
      <mesh position={[0, ceilingY / 2, backZ]} receiveShadow>
        <planeGeometry args={[backWidth, ceilingY]} />
        <meshStandardMaterial {...back} bumpScale={0.8} />
      </mesh>
      <mesh position={[sideX, ceilingY / 2, sideCenterZ]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[depth, ceilingY]} />
        <meshStandardMaterial {...side} bumpScale={0.8} />
      </mesh>
      {/* Shadow-gap skirting: the walls appear to float just above the stone. */}
      <mesh position={[0, 0.03, backZ + 0.012]}>
        <boxGeometry args={[backWidth, 0.06, 0.02]} />
        {gap}
      </mesh>
      <mesh position={[sideX - 0.012, 0.03, sideCenterZ]}>
        <boxGeometry args={[0.02, 0.06, depth]} />
        {gap}
      </mesh>
      <mesh position={[0, ceilingY, sideCenterZ]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[backWidth + 1, depth + 4]} />
        <meshStandardMaterial color="#0b0b0c" roughness={0.9} />
      </mesh>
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

/**
 * The plinth: a slab of smoked glass resting on a recessed black-lacquer base,
 * so it seems to float. A warm light strip in the recess lights the glass from
 * below and runs out along its polished edges.
 */
function GlassPlinth({ lowPower }: { lowPower: boolean }) {
  const { plinthTop } = ROOM;
  const width = 2.5;
  const length = 1.75;
  const slab = 0.12;
  const base = plinthTop - slab;
  const inset = 0.16;
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(width, slab, length)), []);
  useEffect(() => () => edges.dispose(), [edges]);
  const strip = new THREE.Color("#ffd9ad").multiplyScalar(2.4);
  const bw = width - inset * 2;
  const bl = length - inset * 2;
  return (
    <group>
      {/* Black lacquer base, set back from the glass edge */}
      <mesh position={[0, base / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[bw, base, bl]} />
        <meshPhysicalMaterial color="#050506" roughness={0.18} metalness={0.2} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      {/* Light strip around the top of the base, just under the glass */}
      {[
        { position: [0, base - 0.016, bl / 2 + 0.002] as const, size: [bw, 0.022, 0.006] as const },
        { position: [0, base - 0.016, -bl / 2 - 0.002] as const, size: [bw, 0.022, 0.006] as const },
        { position: [bw / 2 + 0.002, base - 0.016, 0] as const, size: [0.006, 0.022, bl] as const },
        { position: [-bw / 2 - 0.002, base - 0.016, 0] as const, size: [0.006, 0.022, bl] as const },
      ].map(({ position, size }) => (
        <mesh key={position.join()} position={[...position]}>
          <boxGeometry args={[...size]} />
          <meshBasicMaterial color={strip} toneMapped={false} />
        </mesh>
      ))}
      <RoundedBox args={[width, slab, length]} radius={0.008} smoothness={2} position={[0, base + slab / 2, 0]} receiveShadow>
        {lowPower ? (
          <meshPhysicalMaterial
            color="#1d2328"
            roughness={0.05}
            metalness={0.1}
            transparent
            opacity={0.78}
            clearcoat={1}
            clearcoatRoughness={0.04}
          />
        ) : (
          <meshPhysicalMaterial
            color="#ffffff"
            roughness={0.06}
            metalness={0}
            transmission={1}
            thickness={0.6}
            ior={1.52}
            attenuationColor="#8fa4a8"
            attenuationDistance={1.1}
            specularIntensity={1}
            clearcoat={1}
            clearcoatRoughness={0.02}
          />
        )}
      </RoundedBox>
      <lineSegments geometry={edges} position={[0, base + slab / 2, 0]}>
        <lineBasicMaterial color="#ffe4c4" transparent opacity={0.42} depthWrite={false} />
      </lineSegments>
      {/* Warm spill from the strip onto the stone around the base */}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} material={spill}>
        <planeGeometry args={[width + 0.9, length + 0.9]} />
      </mesh>
    </group>
  );
}

const spill = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: { uColor: { value: new THREE.Color("#ffc98f").multiplyScalar(0.11) } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      // Distance outside the base's footprint (a rounded rectangle), in plane units.
      vec2 p = abs(vUv - 0.5) * vec2(3.4, 2.65);
      vec2 q = max(p - vec2(1.09, 0.72), 0.0);
      float d = length(q);
      float glow = exp(-d * 9.0) * smoothstep(0.45, 0.2, d);
      gl_FragColor = vec4(uColor * glow, 1.0);
    }
  `,
});

/**
 * Warm grazing lights set into the floor at the foot of the plaster walls, as
 * in a gallery: each throws a tall scallop of light that rakes the texture.
 * Full power uses real spot lights; low power fakes the scallop with an
 * additive gradient so no lights are added.
 */
const WASHERS: { position: [number, number, number]; normal: [number, number, number] }[] = [
  { position: [-1.75, 0, ROOM.backZ], normal: [0, 0, 1] },
  { position: [1.75, 0, ROOM.backZ], normal: [0, 0, 1] },
  { position: [ROOM.sideX, 0, -2.55], normal: [-1, 0, 0] },
  { position: [ROOM.sideX, 0, 0.6], normal: [-1, 0, 0] },
];
const WARM = new THREE.Color("#ffb877");

function WallWashers({ lowPower }: { lowPower: boolean }) {
  const scallop = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: WARM.clone().multiplyScalar(lowPower ? 0.32 : 0.08) } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float x = (vUv.x - 0.5) * 2.0;
            // Narrow at the fixture, widening and fading as it climbs the wall.
            float spread = 0.18 + vUv.y * 0.82;
            float across = exp(-pow(x / spread, 2.0) * 2.4);
            float up = smoothstep(0.0, 0.05, vUv.y) * pow(1.0 - vUv.y, 1.6);
            float hot = exp(-vUv.y * 9.0) * exp(-x * x * 30.0) * 1.6;
            gl_FragColor = vec4(uColor * (across * up + hot), 1.0);
          }
        `,
      }),
    [lowPower],
  );
  useEffect(() => () => scallop.dispose(), [scallop]);
  return (
    <group>
      {WASHERS.map(({ position, normal }) => (
        <Washer key={position.join()} position={position} normal={normal} lowPower={lowPower} scallop={scallop} />
      ))}
    </group>
  );
}

function Washer({
  position,
  normal,
  lowPower,
  scallop,
}: {
  position: [number, number, number];
  normal: [number, number, number];
  lowPower: boolean;
  scallop: THREE.ShaderMaterial;
}) {
  const spot = useRef<THREE.SpotLight>(null);
  const [px, , pz] = position;
  const [nx, , nz] = normal;
  const facing = Math.atan2(nx, nz);
  useLayoutEffect(() => {
    const s = spot.current;
    if (!s) return;
    // Aim up the wall, leaning slightly into it so the light rakes the plaster.
    s.target.position.set(px - nx * 0.05, 3.6, pz - nz * 0.05);
    s.target.updateMatrixWorld();
  }, [px, pz, nx, nz]);
  return (
    <group>
      {/* The fixture: a slot of warm light flush with the stone */}
      <mesh position={[px + nx * 0.14, 0.002, pz + nz * 0.14]} rotation={[-Math.PI / 2, 0, -facing]}>
        <planeGeometry args={[0.2, 0.035]} />
        <meshBasicMaterial color={WARM.clone().multiplyScalar(1.4)} toneMapped={false} />
      </mesh>
      <mesh position={[px + nx * 0.006, 1.7, pz + nz * 0.006]} rotation={[0, facing, 0]} material={scallop}>
        <planeGeometry args={[1.5, 3.4]} />
      </mesh>
      {!lowPower && (
        <spotLight
          ref={spot}
          position={[px + nx * 0.16, 0.04, pz + nz * 0.16]}
          color={WARM}
          intensity={14}
          angle={0.42}
          penumbra={0.85}
          distance={5}
          decay={2}
        />
      )}
    </group>
  );
}

type Relic = "stones" | "ovoid" | "bowl" | "orbit";

/** Four small display cases along the walls, like a gallery of antiquities around the centrepiece. */
const VITRINES: { x: number; z: number; relic: Relic }[] = [
  { x: -2.95, z: -1.2, relic: "stones" },
  { x: -2.95, z: -3.9, relic: "ovoid" },
  { x: 2.95, z: -1.2, relic: "bowl" },
  { x: 2.95, z: -3.9, relic: "orbit" },
];

const CASE = { half: 0.33, baseHeight: 0.92, glassHeight: 0.62, frameTop: 2.25, post: 0.018 };

/**
 * A vitrine in the manner of a museum case: a black plinth, a glass box, and a
 * slim black-steel frame rising to a lid that holds the pin spot lighting the piece.
 */
function Vitrine({ x, z, relic, light }: { x: number; z: number; relic: Relic; light: boolean }) {
  const { half, baseHeight, glassHeight, frameTop, post } = CASE;
  const spot = useRef<THREE.SpotLight>(null);
  useLayoutEffect(() => {
    const s = spot.current;
    if (!s) return;
    s.target.position.set(x, baseHeight + 0.1, z);
    s.target.updateMatrixWorld();
  }, [x, z, baseHeight]);
  const caseEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(half * 1.8, glassHeight, half * 1.8)), [half, glassHeight]);
  useEffect(() => () => caseEdges.dispose(), [caseEdges]);
  const f = half + 0.07;
  const corners: [number, number][] = [[-f, -f], [f, -f], [-f, f], [f, f]];
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, baseHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[half * 2, baseHeight, half * 2]} />
        <meshStandardMaterial color="#0d0d0e" roughness={0.55} metalness={0.2} />
      </mesh>
      <group position={[0, baseHeight, 0]}>
        <RelicObject kind={relic} />
      </group>
      <mesh position={[0, baseHeight + glassHeight / 2, 0]}>
        <boxGeometry args={[half * 1.8, glassHeight, half * 1.8]} />
        <meshPhysicalMaterial color="#d4dde3" roughness={0.03} metalness={0} transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <lineSegments geometry={caseEdges} position={[0, baseHeight + glassHeight / 2, 0]}>
        <lineBasicMaterial color="#c8d3da" transparent opacity={0.22} depthWrite={false} />
      </lineSegments>
      {corners.map(([cx, cz]) => (
        <mesh key={`${cx}${cz}`} position={[cx, frameTop / 2, cz]}>
          <boxGeometry args={[post, frameTop, post]} />
          <meshStandardMaterial color="#09090a" roughness={0.4} metalness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, frameTop + 0.035, 0]}>
        <boxGeometry args={[f * 2 + post, 0.07, f * 2 + post]} />
        <meshStandardMaterial color="#09090a" roughness={0.45} metalness={0.8} />
      </mesh>
      {/* Pin lights in the lid */}
      {[-0.09, 0.09].map((px) =>
        [-0.09, 0.09].map((pz) => (
          <mesh key={`${px}${pz}`} position={[px, frameTop - 0.001, pz]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.012, 12]} />
            <meshBasicMaterial color="#ffe9c8" toneMapped={false} />
          </mesh>
        )),
      )}
      {light && (
        <spotLight
          ref={spot}
          position={[x, frameTop - 0.02, z]}
          color={PIN}
          intensity={60}
          angle={0.17}
          penumbra={0.6}
          distance={5}
          decay={2}
        />
      )}
    </group>
  );
}

const GOLD = { color: "#c99a52", metalness: 1, roughness: 0.3 } as const;

/** The pieces in the side cases: small gilded forms that catch the pin spots. */
function RelicObject({ kind }: { kind: Relic }) {
  const bowl = useMemo(() => {
    if (kind !== "bowl") return null;
    const profile = [
      [0, 0.012], [0.05, 0.012], [0.095, 0.03], [0.112, 0.07], [0.12, 0.072],
      [0.124, 0.07], [0.106, 0.026], [0.06, 0], [0, 0],
    ].map(([px, py]) => new THREE.Vector2(px, py));
    return new THREE.LatheGeometry(profile, 64);
  }, [kind]);
  useEffect(() => () => bowl?.dispose(), [bowl]);
  const gold = <meshStandardMaterial {...GOLD} />;

  if (kind === "stones") {
    const stones: [number, number, number, number, number][] = [
      [0, 0.04, 0.1, 0.042, 0.084],
      [0.008, 0.112, 0.074, 0.032, 0.062],
      [-0.004, 0.166, 0.05, 0.024, 0.042],
    ];
    return (
      <group>
        {stones.map(([sx, y, rx, ry, rz], index) => (
          <mesh key={y} position={[sx, y, 0]} scale={[rx, ry, rz]} rotation={[0, index * 0.7, 0.04 * (index - 1)]} castShadow>
            <sphereGeometry args={[1, 48, 24]} />
            {gold}
          </mesh>
        ))}
      </group>
    );
  }
  if (kind === "ovoid") {
    return (
      <group>
        <mesh position={[0, 0.012, 0]}>
          <cylinderGeometry args={[0.032, 0.036, 0.024, 32]} />
          <meshStandardMaterial color="#0b0b0c" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.024 + 0.118, 0]} scale={[0.072, 0.118, 0.072]} castShadow>
          <sphereGeometry args={[1, 64, 32]} />
          {gold}
        </mesh>
      </group>
    );
  }
  if (kind === "bowl" && bowl) {
    return (
      <mesh geometry={bowl} castShadow>
        {gold}
      </mesh>
    );
  }
  return (
    <group>
      <mesh position={[0, 0, 0]} castShadow>
        <torusGeometry args={[0.12, 0.009, 16, 96, Math.PI]} />
        {gold}
      </mesh>
      <mesh position={[0, 0.034, 0]} castShadow>
        <sphereGeometry args={[0.034, 48, 24]} />
        {gold}
      </mesh>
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
function Canopy({ dim, still }: { dim: Dim; still: boolean }) {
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
      {/* Suspension rods to the ceiling */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * (canopySize / 2 - 0.06), (canopyY + ROOM.ceilingY) / 2, sz * (canopySize / 2 - 0.06)]}
          >
            <cylinderGeometry args={[0.005, 0.005, ROOM.ceilingY - canopyY, 6]} />
            <meshStandardMaterial color="#0c0c0d" roughness={0.4} metalness={0.8} />
          </mesh>
        )),
      )}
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
