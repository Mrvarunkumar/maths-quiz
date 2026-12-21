import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const REDUCED_MOTION = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function IcosahedronWire({ radius }: { radius: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (REDUCED_MOTION || !ref.current) return;
    ref.current.rotation.y += delta * 0.11;
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.09;
  });
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[radius, 2]} />
      <meshBasicMaterial color="#8b5cf6" wireframe transparent opacity={0.28} />
    </mesh>
  );
}

function TorusKnotCore() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (REDUCED_MOTION || !ref.current) return;
    ref.current.rotation.y -= delta * 0.08;
  });
  return (
    <mesh ref={ref} rotation-x={0.65}>
      <torusKnotGeometry args={[1.38, 0.012, 140, 8, 2, 5]} />
      <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} />
    </mesh>
  );
}

function OuterRing() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (REDUCED_MOTION || !ref.current) return;
    ref.current.rotation.z += delta * 0.03;
  });
  return (
    <mesh ref={ref} rotation-x={1.15} rotation-y={0.38}>
      <torusGeometry args={[3.8, 0.008, 8, 180]} />
      <meshBasicMaterial color="#ffb86b" transparent opacity={0.22} />
    </mesh>
  );
}

function ParticleField({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 17;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 11;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 9;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    if (REDUCED_MOTION || !ref.current) return;
    ref.current.rotation.y -= delta * 0.015;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#b9bcff" size={0.018} transparent opacity={0.65} sizeAttenuation />
    </points>
  );
}

interface MathSceneProps {
  compact?: boolean;
  className?: string;
}

export default function MathScene({ compact = false, className = "" }: MathSceneProps) {
  return (
    <div className={`pointer-events-none absolute inset-0 -z-10 ${className}`} aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 10], fov: 55 }}
        frameloop={REDUCED_MOTION ? "demand" : "always"}
      >
        <IcosahedronWire radius={compact ? 2.25 : 3.0} />
        <TorusKnotCore />
        <OuterRing />
        <ParticleField count={compact ? 430 : 850} />
      </Canvas>
    </div>
  );
}
