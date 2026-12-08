import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";

/** Shared measurements, in metres. The camera sits at z ≈ 6.2 looking at the plinth. */
export const ROOM = {
  backZ: -5.6,
  sideX: 4.3,
  canopyY: 3.15,
  canopySize: 2.5,
  plinthTop: 0.36,
  sculptureY: 1.4,
};

const WARM = new THREE.Color("#c98a55");

export function Architecture({
  lowPower,
  dim,
  still,
}: {
  lowPower: boolean;
  dim: { current: number };
  /** True when the visitor prefers reduced motion: ambient flicker and drift stop. */
  still: boolean;
}) {
  return (
    <group>
      <Floor lowPower={lowPower} />
      <Walls />
      <Planters />
      <Plinth />
      <Canopy dim={dim} still={still} />
      <LightCone dim={dim} />
      <Dust count={lowPower ? 380 : 900} still={still} />
    </group>
  );
}

function Floor({ lowPower }: { lowPower: boolean }) {
  const grid = useMemo(() => {
    const points: number[] = [];
    const step = 1.2;
    for (let i = -10; i <= 10; i += 1) {
      points.push(i * step + 0.6, 0.002, -12, i * step + 0.6, 0.002, 12);
      points.push(-12, 0.002, i * step + 0.3, 12, 0.002, i * step + 0.3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26, 26]} />
        {lowPower ? (
          <meshStandardMaterial color="#0a0b0d" roughness={0.38} metalness={0.5} />
        ) : (
          <MeshReflectorMaterial
            resolution={512}
            blur={[180, 50]}
            mixBlur={0.8}
            mixStrength={5}
            mixContrast={1.15}
            mirror={0.8}
            depthScale={0}
            roughness={0.92}
            metalness={0.55}
            color="#08090b"
          />
        )}
      </mesh>
      <lineSegments geometry={grid}>
        <lineBasicMaterial color="#1a1c21" transparent opacity={0.55} />
      </lineSegments>
    </group>
  );
}

/** A soft vertical light wash on a wall: bright at the floor, fading upward. */
function WallWash({
  position,
  rotation = [0, 0, 0],
  width = 1.1,
  height = 2.6,
  strength = 1,
  color = WARM,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  height?: number;
  strength?: number;
  color?: THREE.Color;
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: color }, uStrength: { value: strength } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uStrength;
          varying vec2 vUv;
          void main() {
            float x = (vUv.x - 0.5) * 2.0;
            float spread = mix(0.35, 1.0, vUv.y);
            float across = exp(-pow(x / spread, 2.0) * 2.6);
            float up = pow(1.0 - vUv.y, 1.7);
            float hotspot = exp(-pow(x * 2.2, 2.0) - pow(vUv.y * 7.0, 2.0)) * 1.4;
            gl_FragColor = vec4(uColor * uStrength, (across * up + hotspot) * 0.9);
          }
        `,
      }),
    [color, strength],
  );
  return (
    <mesh position={position} rotation={rotation} material={material}>
      <planeGeometry args={[width, height]} />
    </mesh>
  );
}

function Walls() {
  const { backZ, sideX } = ROOM;
  const depth = 8.6;
  const sideCenterZ = backZ + depth / 2;

  const mullions = useMemo(() => {
    const items: { position: [number, number, number]; size: [number, number, number] }[] = [];
    for (let z = backZ + 0.2; z <= backZ + depth - 0.4; z += 0.52) {
      items.push({ position: [-sideX + 0.06, 2.6, z], size: [0.1, 5.2, 0.05] });
    }
    for (let y = 0.5; y <= 5.2; y += 1.15) {
      items.push({ position: [-sideX + 0.06, y, sideCenterZ - 0.2], size: [0.1, 0.06, depth] });
    }
    return items;
  }, [backZ, sideX, sideCenterZ]);

  const pilasters = useMemo(() => {
    const items: [number, number, number][] = [];
    for (let x = -3.6; x <= 3.7; x += 1.45) items.push([x, 3, backZ + 0.12]);
    return items;
  }, [backZ]);

  const sidePilasters = useMemo(() => {
    const items: [number, number, number][] = [];
    for (let z = backZ + 0.8; z <= backZ + depth - 1; z += 1.5) items.push([sideX - 0.12, 3, z]);
    return items;
  }, [backZ, sideX]);

  const windowGlow = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {},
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
            vec3 night = vec3(0.008, 0.011, 0.015);
            vec3 sky = vec3(0.032, 0.04, 0.052);
            float haze = smoothstep(0.0, 1.0, vUv.y) * (0.6 + 0.4 * vUv.x);
            gl_FragColor = vec4(mix(night, sky, haze), 1.0);
          }
        `,
      }),
    [],
  );

  return (
    <group>
      {/* Back wall with ribbed pilasters */}
      <mesh position={[0, 3, backZ]}>
        <planeGeometry args={[sideX * 2 + 2, 6]} />
        <meshStandardMaterial color="#0c0c0e" roughness={0.95} />
      </mesh>
      {pilasters.map((position) => (
        <mesh key={position.join()} position={position}>
          <boxGeometry args={[0.22, 6, 0.24]} />
          <meshStandardMaterial color="#101013" roughness={0.9} />
        </mesh>
      ))}

      {/* Left wall: a tall gridded window onto the night */}
      <mesh position={[-sideX - 0.02, 2.6, sideCenterZ]} rotation={[0, Math.PI / 2, 0]} material={windowGlow}>
        <planeGeometry args={[depth, 5.2]} />
      </mesh>
      {mullions.map(({ position, size }) => (
        <mesh key={`${position.join()}-${size.join()}`} position={position}>
          <boxGeometry args={size} />
          <meshStandardMaterial color="#050506" roughness={0.8} />
        </mesh>
      ))}

      {/* Right wall: dark masonry with warm grazing light between pilasters */}
      <mesh position={[sideX, 3, sideCenterZ]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[depth, 6]} />
        <meshStandardMaterial color="#110e0c" roughness={0.95} />
      </mesh>
      {sidePilasters.map((position) => (
        <mesh key={position.join()} position={position}>
          <boxGeometry args={[0.24, 6, 0.22]} />
          <meshStandardMaterial color="#141110" roughness={0.9} />
        </mesh>
      ))}
      {sidePilasters.slice(0, -1).map(([x, , z], index) => (
        <WallWash
          key={`wash-${z}`}
          position={[x - 0.14, 1.55, z + 0.75]}
          rotation={[0, -Math.PI / 2, 0]}
          width={1.05}
          height={2.9}
          strength={index === 1 ? 1.25 : 0.95}
        />
      ))}
      <WallWash position={[3.05, 1.3, backZ + 0.02]} width={1.1} height={2.4} strength={0.45} />
    </group>
  );
}

function Planters() {
  const blades = useMemo(() => {
    const rand = seeded(7);
    const positions: number[] = [];
    const colors: number[] = [];
    const beds: { x: number; z0: number; z1: number }[] = [
      { x: ROOM.sideX - 0.62, z0: ROOM.backZ + 0.5, z1: ROOM.backZ + 6.4 },
      { x: -ROOM.sideX + 0.62, z0: ROOM.backZ + 0.5, z1: ROOM.backZ + 5.6 },
    ];
    for (const bed of beds) {
      for (let clump = 0; clump < 26; clump += 1) {
        const cz = bed.z0 + rand() * (bed.z1 - bed.z0);
        const cx = bed.x + (rand() - 0.5) * 0.3;
        for (let b = 0; b < 14; b += 1) {
          const bx = cx + (rand() - 0.5) * 0.12;
          const bz = cz + (rand() - 0.5) * 0.12;
          const h = 0.18 + rand() * 0.42;
          const lean = (rand() - 0.5) * 0.35;
          positions.push(bx, 0.46, bz, bx + lean * h, 0.46 + h, bz + (rand() - 0.5) * 0.2 * h);
          colors.push(0.012, 0.014, 0.01, 0.06, 0.075, 0.045);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  }, []);

  const lamps = useMemo(() => {
    const items: [number, number, number][] = [];
    for (let z = ROOM.backZ + 1.4; z < ROOM.backZ + 6.4; z += 1.5) items.push([ROOM.sideX - 0.3, 0.47, z]);
    return items;
  }, []);

  return (
    <group>
      <mesh position={[ROOM.sideX - 0.62, 0.22, ROOM.backZ + 3.45]}>
        <boxGeometry args={[0.7, 0.44, 6]} />
        <meshStandardMaterial color="#0d0d0f" roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[-ROOM.sideX + 0.62, 0.22, ROOM.backZ + 3.05]}>
        <boxGeometry args={[0.7, 0.44, 5.2]} />
        <meshStandardMaterial color="#0d0d0f" roughness={0.7} metalness={0.2} />
      </mesh>
      <lineSegments geometry={blades}>
        <lineBasicMaterial vertexColors />
      </lineSegments>
      {lamps.map((position) => (
        <group key={position.join()} position={position}>
          <mesh>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshBasicMaterial color="#ffd2a0" toneMapped={false} />
          </mesh>
          <pointLight color={WARM} intensity={1.6} distance={2.6} decay={2} position={[0, 0.1, 0]} />
        </group>
      ))}
    </group>
  );
}

function Plinth() {
  const pool = useMemo(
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
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            float d = length((vUv - 0.5) * vec2(1.0, 1.35));
            float glow = exp(-d * d * 9.0);
            gl_FragColor = vec4(vec3(0.62, 0.66, 0.72), glow * 0.1);
          }
        `,
      }),
    [],
  );

  return (
    <group>
      <mesh position={[0, 0.17, 0]}>
        <boxGeometry args={[2.5, 0.34, 1.75]} />
        <meshStandardMaterial color="#141519" roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.348, 0]}>
        <boxGeometry args={[2.52, 0.014, 1.77]} />
        <meshStandardMaterial color="#2a2d33" roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.357, 0]} rotation={[-Math.PI / 2, 0, 0]} material={pool}>
        <planeGeometry args={[2.4, 1.7]} />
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

function Canopy({ dim, still }: { dim: { current: number }; still: boolean }) {
  const { canopyY, canopySize } = ROOM;
  const { emitters, filaments, emitterMaterial } = useMemo(() => {
    const rand = seeded(23);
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
        const y = canopyY - 0.04;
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

  const filamentMaterial = useRef<THREE.LineBasicMaterial>(null);
  useFrame((state, delta) => {
    if (!still) emitterMaterial.uniforms.uTime.value += delta;
    emitterMaterial.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    emitterMaterial.uniforms.uDim.value = 0.55 + dim.current * 0.45;
    if (filamentMaterial.current) filamentMaterial.current.opacity = 0.45 + dim.current * 0.55;
  });

  const rim = canopySize / 2;
  return (
    <group>
      <mesh position={[0, canopyY + 0.06, 0]}>
        <boxGeometry args={[canopySize, 0.12, canopySize]} />
        <meshStandardMaterial color="#090a0c" roughness={0.55} metalness={0.6} />
      </mesh>
      {[
        { p: [0, canopyY, rim] as const, s: [canopySize, 0.012, 0.012] as const },
        { p: [0, canopyY, -rim] as const, s: [canopySize, 0.012, 0.012] as const },
        { p: [rim, canopyY, 0] as const, s: [0.012, 0.012, canopySize] as const },
        { p: [-rim, canopyY, 0] as const, s: [0.012, 0.012, canopySize] as const },
      ].map(({ p, s }) => (
        <mesh key={p.join()} position={[...p]}>
          <boxGeometry args={[...s]} />
          <meshBasicMaterial color="#33383f" />
        </mesh>
      ))}
      <mesh position={[0, canopyY - 0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[canopySize, canopySize]} />
        <meshBasicMaterial color="#0c0e11" />
      </mesh>
      <lineSegments geometry={filaments}>
        <lineBasicMaterial
          ref={filamentMaterial}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
      <points geometry={emitters} material={emitterMaterial} />
    </group>
  );
}

/** A faint volume of light between the canopy and the plinth. */
function LightCone({ dim }: { dim: { current: number } }) {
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
            float body = pow(facing, 2.2);
            float fade = smoothstep(0.0, 0.35, vHeight) * (0.35 + 0.65 * vHeight);
            gl_FragColor = vec4(vec3(0.7, 0.76, 0.86), body * fade * 0.03 * uDim);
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
    const rand = seeded(99);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const nearCone = i < count * 0.45;
      const r = nearCone ? Math.sqrt(rand()) * 1.5 : 0;
      const a = rand() * Math.PI * 2;
      positions[i * 3] = nearCone ? Math.cos(a) * r : (rand() - 0.5) * 8;
      positions[i * 3 + 1] = 0.3 + rand() * 3.4;
      positions[i * 3 + 2] = nearCone ? Math.sin(a) * r : ROOM.backZ + rand() * 9;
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
          vBright = (0.06 + inLight * 0.32) * twinkle;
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

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
