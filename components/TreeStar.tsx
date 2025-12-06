import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';

interface TreeStarProps {
  mode: TreeMode;
}

export const TreeStar: React.FC<TreeStarProps> = ({ mode }) => {
  const starRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const prevModeRef = useRef<TreeMode | null>(null);

  // Animation state refs
  const flashIntensityRef = useRef(0);
  const starOpacityRef = useRef(1);

  // Create a 5-pointed star shape
  const starShape = useMemo(() => {
    const shape = new THREE.Shape();
    const outerRadius = 0.8; // Larger star
    const innerRadius = 0.32;
    const points = 5;

    for (let i = 0; i < points * 2; i++) {
      // Changed to + Math.PI / 2 to make the star point UP
      const angle = (i * Math.PI) / points + Math.PI / 2;
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      if (i === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    }
    shape.closePath();

    return shape;
  }, []);

  const extrudeSettings = {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  };

  // Target positions
  const formedPos = useMemo(() => new THREE.Vector3(0, 13.2, 0), []); // Raised to 13.2 to sit on top
  // Memoize chaos position to prevent jitter on re-renders
  const chaosPos = useMemo(() => new THREE.Vector3(
    Math.random() * 20 - 10,
    15 + Math.random() * 10,
    Math.random() * 20 - 10
  ), []);

  useFrame((state, delta) => {
    if (!starRef.current || !materialRef.current || !lightRef.current) return;

    const isFormed = mode === TreeMode.FORMED;
    const time = state.clock.elapsedTime;

    // Detect mode change to FORMED (Reappearance)
    if (isFormed && prevModeRef.current !== TreeMode.FORMED) {
      // Instant Reset to original position
      starRef.current.position.copy(formedPos);
      starRef.current.rotation.set(0, 0, 0); // Reset rotation base

      // Reset opacity and visibility
      starOpacityRef.current = 1;
      materialRef.current.opacity = 1;
      materialRef.current.visible = true;

      // Trigger "Strong Flash"
      flashIntensityRef.current = 20; // High intensity for the flash
    }

    if (isFormed) {
      // --- FORMED MODE BEHAVIOR ---

      // Handle Flash Decay
      if (flashIntensityRef.current > 0) {
        // Fast decay for the flash
        flashIntensityRef.current = THREE.MathUtils.lerp(flashIntensityRef.current, 0, delta * 5);
        if (flashIntensityRef.current < 0.1) flashIntensityRef.current = 0;
      }

      // Gentle floating when settled
      starRef.current.position.y = formedPos.y + Math.sin(time * 1.5) * 0.05;

      // Gentle rotation - Left/Right (Y-axis)
      starRef.current.rotation.y = time * 0.8;

    } else {
      // --- CHAOS MODE BEHAVIOR (Disappearing) ---

      // Twinkling Disappearance Logic
      if (starOpacityRef.current > 0) {
        // Fade out over ~1 second
        starOpacityRef.current = Math.max(0, starOpacityRef.current - delta * 1.0);

        // Twinkle effect: Modulate opacity with high frequency sine wave
        // As it fades, the twinkle becomes more erratic or just fades
        const twinkle = Math.sin(time * 25) * 0.5 + 0.5; // Fast flicker

        // Apply opacity with twinkle
        // We keep the base fade (starOpacityRef) and modulate it
        materialRef.current.opacity = starOpacityRef.current * (0.3 + 0.7 * twinkle);

        // Optional: Move slightly upwards or towards chaos pos while fading
        starRef.current.position.lerp(chaosPos, delta * 0.5);

        // Spin while disappearing
        starRef.current.rotation.x += delta * 2;
        starRef.current.rotation.y += delta * 3;
      } else {
        // Fully invisible
        materialRef.current.opacity = 0;
        materialRef.current.visible = false;
      }
    }

    // Update Light and Emissive Intensity
    // Base intensity + Pulse (breathing) + Flash
    const baseIntensity = 2;
    const pulse = Math.sin(time * 3) * 0.5;

    // Calculate final intensity
    // If fading out (Chaos), the light should fade with the star
    const fadeFactor = isFormed ? 1 : starOpacityRef.current;

    const totalIntensity = (baseIntensity + pulse + flashIntensityRef.current) * fadeFactor;

    lightRef.current.intensity = totalIntensity;
    materialRef.current.emissiveIntensity = totalIntensity;

    prevModeRef.current = mode;
  });

  return (
    <group ref={starRef} position={[0, 13, 0]}>
      {/* Star Mesh - upright (XY plane) */}
      <mesh rotation={[0, 0, 0]}>
        <extrudeGeometry args={[starShape, extrudeSettings]} />
        <meshStandardMaterial
          ref={materialRef}
          color="#D4AF37"
          emissive="#FFD700"
          emissiveIntensity={2}
          metalness={0.9}
          roughness={0.1}
          toneMapped={false}
          transparent={true} // Enable transparency for fading
        />
      </mesh>

      {/* Eyes (Mario Star Style) */}
      <group position={[0, 0.05, 0.3]}> {/* Moved forward to z=0.3 to ensure visibility */}
        {/* Left Eye */}
        <mesh position={[-0.18, 0, 0]}>
          <capsuleGeometry args={[0.07, 0.22, 4, 8]} /> {/* Slightly larger */}
          <meshBasicMaterial color="black" toneMapped={false} />
        </mesh>
        {/* Right Eye */}
        <mesh position={[0.18, 0, 0]}>
          <capsuleGeometry args={[0.07, 0.22, 4, 8]} /> {/* Slightly larger */}
          <meshBasicMaterial color="black" toneMapped={false} />
        </mesh>
      </group>

      {/* Point Light for glow effect */}
      <pointLight
        ref={lightRef}
        color="#FFD700"
        intensity={2}
        distance={5}
        decay={2}
      />
    </group>
  );
};
