import React, { useRef, Suspense, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

// Organic Interconnected Node Form
function InterconnectedRings() {
  const groupRef = useRef<THREE.Group>(null);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const ring3 = useRef<THREE.Mesh>(null);
  const sphereCenter = useRef<THREE.Mesh>(null);
  const sphereAccent = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Gentle global rotation
    groupRef.current.rotation.y += delta * 0.22;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.4) * 0.08;

    // Pointer parallax response
    const targetX = (state.pointer.x * Math.PI) / 8;
    const targetY = (-state.pointer.y * Math.PI) / 10;
    groupRef.current.rotation.y += (targetX - groupRef.current.rotation.y * 0.1) * 0.03;
    groupRef.current.rotation.x += (targetY - groupRef.current.rotation.x * 0.1) * 0.03;

    // Subtle individual breathing
    if (ring1.current) ring1.current.rotation.z += delta * 0.15;
    if (ring2.current) ring2.current.rotation.x -= delta * 0.12;
    if (ring3.current) ring3.current.rotation.y += delta * 0.18;
    if (sphereCenter.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.5) * 0.04;
      sphereCenter.current.scale.set(s, s, s);
    }
  });

  return (
    <group ref={groupRef as any}>
      {/* Primary Forest Green Ring (Community anchor) */}
      <mesh
        ref={ring1 as any}
        position={[0, 0, 0]}
        rotation={[Math.PI / 4, Math.PI / 6, 0]}
      >
        <torusGeometry args={[1.35, 0.22, 32, 64]} />
        <meshStandardMaterial color="#244C3B" roughness={0.28} metalness={0.1} />
      </mesh>

      {/* Translucent Sage Ring (Interlocking peer) */}
      <mesh
        ref={ring2 as any}
        position={[0.3, 0.1, 0.2]}
        rotation={[-Math.PI / 3, Math.PI / 5, Math.PI / 8]}
      >
        <torusGeometry args={[1.15, 0.18, 32, 64]} />
        <meshPhysicalMaterial
          color="#A7B9A1"
          roughness={0.2}
          transmission={0.45}
          thickness={0.8}
          ior={1.4}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Warm Cream Ring (Harmonious orbit) */}
      <mesh
        ref={ring3 as any}
        position={[-0.25, -0.2, -0.2]}
        rotation={[Math.PI / 2.5, -Math.PI / 4, Math.PI / 3]}
      >
        <torusGeometry args={[0.95, 0.15, 32, 64]} />
        <meshStandardMaterial color="#EDEAE1" roughness={0.2} metalness={0.05} />
      </mesh>

      {/* Central Heart Sphere (The Gathering Node) */}
      <mesh ref={sphereCenter as any} position={[0, 0, 0]}>
        <sphereGeometry args={[0.42, 32, 32]} />
        <meshPhysicalMaterial
          color="#A7B9A1"
          roughness={0.2}
          transmission={0.45}
          thickness={0.8}
          ior={1.4}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Terracotta Companion Node (Individual warmth) */}
      <mesh
        ref={sphereAccent as any}
        position={[1.1, 0.8, 0.4]}
      >
        <sphereGeometry args={[0.24, 32, 32]} />
        <meshStandardMaterial color="#C98569" roughness={0.35} metalness={0.05} />
      </mesh>

      {/* Small satellite node */}
      <mesh position={[-1.2, -0.7, 0.3]}>
        <sphereGeometry args={[0.18, 24, 24]} />
        <meshStandardMaterial color="#244C3B" roughness={0.28} metalness={0.1} />
      </mesh>

      {/* Subtle connection link */}
      <mesh position={[0.7, -0.9, -0.3]}>
        <sphereGeometry args={[0.14, 24, 24]} />
        <meshStandardMaterial color="#EDEAE1" roughness={0.2} metalness={0.05} />
      </mesh>
    </group>
  );
}

// Fallback visual for devices without WebGL or reduced-motion
function StaticOrganicFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center p-8">
      <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
        <div className="absolute w-56 h-56 rounded-full bg-forest-100/70 border border-forest/20 animate-pulse" />
        <div className="absolute w-44 h-44 rounded-full bg-sage-light border border-sage/60 rotate-12" />
        <div className="absolute w-32 h-32 rounded-full bg-cream border border-forest/30 shadow-card" />
        <div className="absolute w-12 h-12 rounded-full bg-terracotta translate-x-16 -translate-y-12 shadow-soft" />
        <div className="absolute w-8 h-8 rounded-full bg-forest -translate-x-16 translate-y-14" />
      </div>
    </div>
  );
}

export const ConnectionSculpture: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [hasWebGL, setHasWebGL] = useState<boolean | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    // Check WebGL availability
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      setHasWebGL(Boolean(gl));
    } catch {
      setHasWebGL(false);
    }

    // Check reduced motion preference
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mq.matches);
    }
  }, []);

  if (hasWebGL === false || prefersReducedMotion) {
    return <StaticOrganicFallback />;
  }

  return (
    <div className={`relative w-full h-[380px] sm:h-[460px] lg:h-[520px] select-none ${className}`}>
      <Suspense fallback={<StaticOrganicFallback />}>
        <Canvas
          camera={{ position: [0, 0, 4.4], fov: 45 }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
          }}
        >
          {/* Subtle natural lighting */}
          <ambientLight intensity={0.9} color="#FAF8F5" />
          <directionalLight position={[4, 5, 4]} intensity={1.2} color="#FFFFFF" />
          <directionalLight position={[-4, -3, -2]} intensity={0.5} color="#A7B9A1" />
          <pointLight position={[0, 0, 1]} intensity={0.6} color="#C98569" distance={4} />

          <Float speed={1.8} rotationIntensity={0.3} floatIntensity={0.5}>
            <InterconnectedRings />
          </Float>
        </Canvas>
      </Suspense>

      {/* Subtle organic caption */}
      <div className="absolute bottom-2 right-4 text-[11px] font-medium text-stone-muted/70 tracking-wider pointer-events-none uppercase">
        Organic Connection Sculpture
      </div>
    </div>
  );
};

export default ConnectionSculpture;
