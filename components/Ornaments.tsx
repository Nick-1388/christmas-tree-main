import React, { useMemo, useRef, useState, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';
import { GiftBox } from './GiftBox';

interface OrnamentsProps {
  mode: TreeMode;
  count: number;
}

type OrnamentType = 'ball' | 'gift' | 'light';

interface InstanceData {
  chaosPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  type: OrnamentType;
  color: THREE.Color;
  scale: number;
  speed: number;
  rotationOffset: THREE.Euler;
}

// Individual Gift component for animation
const AnimatedGift: React.FC<{ data: InstanceData; mode: TreeMode }> = ({ data, mode }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const isFormed = mode === TreeMode.FORMED;
    const dest = isFormed ? data.targetPos : data.chaosPos;
    const step = delta * data.speed;

    groupRef.current.position.lerp(dest, step);

    // Add wobble when formed
    if (isFormed && groupRef.current.position.distanceTo(data.targetPos) < 0.5) {
      groupRef.current.position.y += Math.sin(state.clock.elapsedTime * 2 + data.chaosPos.x) * 0.002;
    }

    // Rotation
    groupRef.current.rotation.x += delta * 0.5;
    groupRef.current.rotation.y += delta * 0.2;
  });

  return (
    <group ref={groupRef} scale={data.scale}>
      <GiftBox color={data.color} />
    </group>
  );
};

export const Ornaments: React.FC<OrnamentsProps> = React.memo(({ mode, count }) => {
  // We use 3 separate InstancedMeshes for different geometries/materials to reduce draw calls
  // but allow unique shapes.
  const ballsRef = useRef<THREE.InstancedMesh>(null);
  const giftsRef = useRef<THREE.InstancedMesh>(null);
  const lightsRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Generate data once
  const { ballsData, giftsData, lightsData } = useMemo(() => {
    const _balls: InstanceData[] = [];
    const _gifts: InstanceData[] = [];
    const _lights: InstanceData[] = [];

    const height = 11; // Slightly smaller than foliage
    const maxRadius = 4.5;

    // Luxury Colors
    const gold = new THREE.Color("#D4AF37");
    const red = new THREE.Color("#8B0000"); // Dark Velvet Red
    const emerald = new THREE.Color("#004422");
    const whiteGold = new THREE.Color("#F5E6BF");

    const palette = [gold, red, gold, whiteGold];

    for (let i = 0; i < count; i++) {
      const rnd = Math.random();
      let type: OrnamentType = 'ball';
      if (rnd > 0.8) type = 'gift';
      if (rnd > 0.9) type = 'light'; // Less lights as geometry, more via bloom

      // 1. Target Position (Spiral with heavy density at bottom)
      // Use power function to bias distribution toward bottom (lower yNorm values)
      const yNorm = Math.pow(Math.random(), 2.5); // Heavy concentration at bottom
      const y = yNorm * height + 0.5;
      const rScale = (1 - yNorm);
      const theta = y * 10 + Math.random() * Math.PI * 2; // Wind around

      // Push ornaments slightly outside the foliage radius
      const r = maxRadius * rScale + (Math.random() * 0.5);

      const targetPos = new THREE.Vector3(
        r * Math.cos(theta),
        y,
        r * Math.sin(theta)
      );

      // 2. Chaos Position
      const cR = 15 + Math.random() * 15;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(2 * Math.random() - 1);
      const chaosPos = new THREE.Vector3(
        cR * Math.sin(cPhi) * Math.cos(cTheta),
        cR * Math.sin(cPhi) * Math.sin(cTheta) + 5,
        cR * Math.cos(cPhi)
      );

      const scale = type === 'light' ? 0.15 : (0.2 + Math.random() * 0.25);
      const color = type === 'light' ? new THREE.Color("#FFFFAA") : palette[Math.floor(Math.random() * palette.length)];

      const data: InstanceData = {
        chaosPos,
        targetPos,
        type,
        color,
        scale,
        speed: 0.5 + Math.random() * 1.5, // Random speed for physics feel
        rotationOffset: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0)
      };

      if (type === 'ball') _balls.push(data);
      else if (type === 'gift') _gifts.push(data);
      else _lights.push(data);
    }

    return { ballsData: _balls, giftsData: _gifts, lightsData: _lights };
  }, [count]);

  useLayoutEffect(() => {
    // Set initial colors
    [
      { ref: ballsRef, data: ballsData },
      { ref: giftsRef, data: giftsData },
      { ref: lightsRef, data: lightsData }
    ].forEach(({ ref, data }) => {
      if (ref.current) {
        data.forEach((d, i) => {
          ref.current!.setColorAt(i, d.color);
        });
        ref.current.instanceColor!.needsUpdate = true;
      }
    });
  }, [ballsData, giftsData, lightsData]);

  useFrame((state, delta) => {
    const isFormed = mode === TreeMode.FORMED;
    const time = state.clock.elapsedTime;

    // Helper to update a mesh ref with optimization
    const updateMesh = (ref: React.RefObject<THREE.InstancedMesh>, data: InstanceData[]) => {
      if (!ref.current) return;

      let needsUpdate = false;

      data.forEach((d, i) => {
        const dest = isFormed ? d.targetPos : d.chaosPos;

        ref.current!.getMatrixAt(i, dummy.matrix);
        dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);

        // Check if object is close enough to destination - skip update if settled
        const distToDest = dummy.position.distanceTo(dest);
        const isSettled = distToDest < 0.01;

        // Only update if not settled or if it's a light (needs constant pulsing)
        if (!isSettled || d.type === 'light') {
          const step = delta * d.speed;
          dummy.position.lerp(dest, step);

          // Add wobble when formed and close to target
          if (isFormed && distToDest < 0.5) {
            dummy.position.y += Math.sin(time * 2 + d.chaosPos.x) * 0.002;
          }

          // Rotation - only update if moving or is a gift
          if (d.type === 'gift') {
            dummy.rotation.x += delta * 0.5;
            dummy.rotation.y += delta * 0.2;
          } else if (!isSettled) {
            // Balls face out - only update when moving
            dummy.lookAt(0, dummy.position.y, 0);
          }

          dummy.scale.setScalar(d.scale);
          if (d.type === 'light') {
            // Pulsate lights
            const pulse = 1 + Math.sin(time * 5 + d.chaosPos.y) * 0.3;
            dummy.scale.multiplyScalar(pulse);
          }

          dummy.updateMatrix();
          ref.current!.setMatrixAt(i, dummy.matrix);
          needsUpdate = true;
        }
      });

      if (needsUpdate) ref.current.instanceMatrix.needsUpdate = true;
    };

    updateMesh(ballsRef, ballsData);
    updateMesh(giftsRef, giftsData);
    updateMesh(lightsRef, lightsData);
  });

  return (
    <>
      {/* Balls: High Gloss Gold/Red */}
      <instancedMesh ref={ballsRef} args={[undefined, undefined, ballsData.length]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial
          roughness={0.1}
          metalness={0.9}
          envMapIntensity={1.5}
        />
      </instancedMesh>

      {/* Gifts: Individual gift boxes with ribbons and bows */}
      {giftsData.map((data, i) => (
        <AnimatedGift key={`gift-${i}`} data={data} mode={mode} />
      ))}

      {/* Lights: Emissive small spheres */}
      <instancedMesh ref={lightsRef} args={[undefined, undefined, lightsData.length]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial
          emissive="white"
          emissiveIntensity={2}
          toneMapped={false}
          color="white" // Tinted by instance color (yellowish)
        />
      </instancedMesh>
    </>
  );
});