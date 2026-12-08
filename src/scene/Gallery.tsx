import { useEffect, useMemo, useRef, useState, type JSX } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ExhibitSlug } from "../data/portfolio";
import { motionSettings } from "./motion";
import { breachFlags, createParticleMaterial, recenter } from "./particles";
import { generateSculpture, particleCount } from "./sculptures";

export type GalleryProps = {
  slug: ExhibitSlug;
  reducedMotion: boolean;
  dimmed: boolean;
  pointer: { x: number; y: number };
  onAnchor: (point: { x: number; y: number }) => void;
};

const galleryCamera = { position: [0, 1.32, 4.55] as [number, number, number], fov: 32, near: 0.1, far: 40 };

function createGalleryRenderer(canvas: HTMLCanvasElement | OffscreenCanvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setClearColor("#07080a", 1);
  return renderer;
}

export function Gallery(props: GalleryProps): JSX.Element {
  return (
    <div className="h-full w-full">
      <Canvas dpr={[1, 1.5]} camera={galleryCamera} gl={createGalleryRenderer}>
        <color attach="background" args={["#07080a"]} />
        <fog attach="fog" args={["#07080a", 7.5, 16]} />
        <Stage {...props} />
      </Canvas>
    </div>
  );
}

function Stage({ slug, reducedMotion, dimmed, pointer, onAnchor }: GalleryProps) {
  const [count, setCount] = useState(() => particleCount(window.innerWidth));
  const material = useMemo(() => createParticleMaterial(), []);
  const geometry = useMemo(() => buildGeometry(slug, count), [count]);
  const pointerRef = useRef(pointer);
  const anchorRef = useRef(onAnchor);
  const reducedRef = useRef(reducedMotion);
  const slugRef = useRef(slug);
  const anchor = useMemo(() => new THREE.Vector3(0.48, 1.48, 0.05), []);
  pointerRef.current = pointer;
  anchorRef.current = onAnchor;
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const onResize = () => setCount(particleCount(window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (slugRef.current === slug) return;
    const position = geometry.getAttribute("position") as THREE.BufferAttribute;
    const target = geometry.getAttribute("aTarget") as THREE.BufferAttribute;
    const fromBreach = geometry.getAttribute("aFromBreach") as THREE.BufferAttribute;
    const toBreach = geometry.getAttribute("aToBreach") as THREE.BufferAttribute;
    (position.array as Float32Array).set(target.array as Float32Array);
    (fromBreach.array as Float32Array).set(toBreach.array as Float32Array);
    const raw = generateSculpture(slug, count);
    (target.array as Float32Array).set(recenter(raw));
    (toBreach.array as Float32Array).set(breachFlags(raw));
    position.needsUpdate = true;
    target.needsUpdate = true;
    fromBreach.needsUpdate = true;
    toBreach.needsUpdate = true;
    material.uniforms.uMorph.value = 0;
    slugRef.current = slug;
  }, [slug, count, geometry, material]);

  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const settings = motionSettings(reducedRef.current);
    const morph = material.uniforms.uMorph;
    if (morph.value < 1) morph.value = Math.min(1, morph.value + delta / 0.9);
    material.uniforms.uTime.value += delta;
    material.uniforms.uTurbulence.value = settings.turbulence;
    material.uniforms.uPixelRatio.value = state.gl.getPixelRatio();

    const camera = state.camera;
    const aimX = pointerRef.current.x * 0.42 * settings.parallax;
    const aimY = 1.32 + pointerRef.current.y * 0.16 * settings.parallax;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, aimX, 0.06);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, aimY, 0.06);
    camera.lookAt(0, 1.18, 0);

    anchor.project(camera);
    const width = state.size.width;
    const height = state.size.height;
    anchorRef.current({
      x: (anchor.x * 0.5 + 0.5) * width,
      y: (-anchor.y * 0.5 + 0.5) * height,
    });
  });

  const glow = dimmed ? 0.35 : 1;

  return (
    <>
      <ambientLight intensity={0.55 * glow} />
      <directionalLight position={[0.2, 4.2, 1.2]} intensity={4.2 * glow} color="#f4f1ea" />
      <spotLight
        position={[3.4, 2.4, 1.4]}
        angle={0.55}
        penumbra={0.85}
        intensity={18 * glow}
        color="#c4a574"
        distance={12}
      />
      <Room />
      <Canopy />
      <points geometry={geometry} material={material} position={[0, 1.22, 0]} />
    </>
  );
}

function buildGeometry(slug: ExhibitSlug, count: number) {
  const raw = generateSculpture(slug, count);
  const centered = recenter(raw);
  const flags = breachFlags(raw);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(centered.slice(), 3));
  geometry.setAttribute("aTarget", new THREE.BufferAttribute(centered.slice(), 3));
  geometry.setAttribute("aFromBreach", new THREE.BufferAttribute(flags.slice(), 1));
  geometry.setAttribute("aToBreach", new THREE.BufferAttribute(flags.slice(), 1));
  return geometry;
}

function Room() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#2c3038" roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[2.35, 0.32, 1.7]} />
        <meshStandardMaterial color="#14161b" roughness={0.42} metalness={0.48} />
      </mesh>
      <mesh position={[0, 1.7, -3.6]}>
        <planeGeometry args={[16, 5.2]} />
        <meshStandardMaterial color="#0b0d11" roughness={1} />
      </mesh>
      <mesh position={[4.5, 1.6, -0.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, 4.4]} />
        <meshStandardMaterial color="#14110e" roughness={0.95} />
      </mesh>
      <mesh position={[4.46, 1.55, -0.15]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.15, 2.05]} />
        <meshStandardMaterial color="#c4a574" emissive="#c4a574" emissiveIntensity={0.35} />
      </mesh>
      {Array.from({ length: 7 }, (_, index) => (
        <mesh key={index} position={[-3.35, 1.55, -2.4 + index * 0.7]}>
          <boxGeometry args={[0.045, 3.3, 0.08]} />
          <meshStandardMaterial color="#101216" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Canopy() {
  const { filaments, studs } = useMemo(() => {
    const drops: number[] = [];
    const dots: number[] = [];
    for (let x = 0; x < 10; x += 1) {
      for (let z = 0; z < 10; z += 1) {
        const px = (x - 4.5) * 0.16;
        const pz = (z - 4.5) * 0.16;
        dots.push(px, 2.82, pz);
        drops.push(px, 2.8, pz, px, 1.85, pz);
      }
    }
    const filamentGeometry = new THREE.BufferGeometry();
    filamentGeometry.setAttribute("position", new THREE.Float32BufferAttribute(drops, 3));
    const studGeometry = new THREE.BufferGeometry();
    studGeometry.setAttribute("position", new THREE.Float32BufferAttribute(dots, 3));
    return { filaments: filamentGeometry, studs: studGeometry };
  }, []);

  return (
    <group>
      <mesh position={[0, 2.9, 0]}>
        <boxGeometry args={[1.85, 0.05, 1.85]} />
        <meshStandardMaterial color="#1b1e24" metalness={0.4} roughness={0.45} />
      </mesh>
      <lineSegments geometry={filaments}>
        <lineBasicMaterial color="#d7dde6" transparent opacity={0.28} />
      </lineSegments>
      <points geometry={studs}>
        <pointsMaterial color="#f7f4ee" size={0.025} sizeAttenuation />
      </points>
    </group>
  );
}
