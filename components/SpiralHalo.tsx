import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';

interface SpiralHaloProps {
    mode: TreeMode;
}

const vertexShader = `
  uniform float uTime;
  uniform float uProgress;
  
  attribute float aOffset;
  attribute float aSpeed;
  attribute float aSize;
  
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  void main() {
    // --- PARAMETER: SPEED ---
    // Controls how fast the lights flow upward
    // Lower = Slower (e.g., 0.02 is very slow, 0.1 is fast)
    float speedMultiplier = 0.01; 
    float t = mod(aOffset + uTime * aSpeed * speedMultiplier, 1.0);
    
    // --- PARAMETER: SPIRAL SHAPE ---
    float height = 12.0;       // Total height of the spiral
    float maxRadius = 6.5;     // Radius at the bottom (wider than tree)
    float rotations = 5.0;     // How many times it wraps around
    
    // --- PARAMETER: BOTTOM START ---
    // Controls where the spiral starts from the bottom
    // 0.0 = Floor level, 2.0 = Slightly up the trunk
    float yOffset = 0.5; 
    
    float y = yOffset + t * (height - yOffset);
    
    // Radius calculation
    float expansion = (1.0 - uProgress) * 4.0;
    float radius = (maxRadius * (1.0 - t)) + expansion;
    
    float angle = t * 2.0 * 3.14159 * rotations;
    
    vec3 spiralPos = vec3(
      radius * cos(angle),
      y,
      radius * sin(angle)
    );
    
    // Scatter effect when dissolving
    if (uProgress < 0.9) {
      spiralPos += vec3(
        sin(uTime * 2.0 + aOffset * 10.0) * (1.0 - uProgress),
        cos(uTime * 1.5 + aOffset * 8.0) * (1.0 - uProgress),
        sin(uTime * 2.5 + aOffset * 12.0) * (1.0 - uProgress)
      );
    }
    
    vec4 mvPosition = modelViewMatrix * vec4(spiralPos, 1.0);
    
    // --- PARAMETER: PARTICLE SIZE ---
    // Controls the size of the "diamonds"
    // mix(MinSize, MaxSize, RandomFactor)
    float minSize = 2.0;
    float maxSize = 4.0;
    float size = mix(minSize, maxSize, aSize);
    
    gl_PointSize = size * (300.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
    
    // --- PARAMETER: COLOR ---
    // Diamond/Snowflake colors (White with slight blue tint)
    vec3 color1 = vec3(0.95, 0.98, 1.0); // Diamond White
    vec3 color2 = vec3(0.8, 0.9, 1.0);   // Icy Blue White
    vColor = mix(color1, color2, aSize); // Random mix
    
    // Alpha/Fade logic (restored to original)
    float edgeFade = smoothstep(0.0, 0.1, t) * (1.0 - pow(t, 4.0));
    vAlpha = edgeFade * uProgress;
    
    vTwinkle = aOffset * 20.0; // Random offset for twinkling
  }
`;

const fragmentShader = `
  uniform float uTime;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  void main() {
    // --- PARAMETER: SHAPE ---
    // Diamond/Star shape logic
    vec2 coord = gl_PointCoord - vec2(0.5);
    float r = length(coord);
    
    if (r > 0.5) discard;
    
    // --- PARAMETER: TWINKLE SPEED ---
    // Controls how fast the stars twinkle
    float twinkleSpeed = 4.0;
    float twinkle = 0.6 + 0.4 * sin(uTime * twinkleSpeed + vTwinkle);
    
    // Diamond-like glow (sharper center)
    // pow(..., 4.0) makes it very sharp/shiny like a gem
    float glow = 1.0 - (r * 2.0);
    glow = pow(glow, 4.0); 
    
    // Add a "sparkle" cross effect
    // float cross = 1.0 - min(abs(coord.x * 20.0), abs(coord.y * 20.0));
    // glow = max(glow, cross * 0.5); // Optional: adds cross flare
    
    gl_FragColor = vec4(vColor, vAlpha * glow * twinkle);
  }
`;

export const SpiralHalo: React.FC<SpiralHaloProps> = ({ mode }) => {
    const pointsRef = useRef<THREE.Points>(null);
    const particleCount = 1200; // More particles for "bracelet" look

    const { offsets, speeds, sizes } = useMemo(() => {
        const offsetsArray = new Float32Array(particleCount);
        const speedsArray = new Float32Array(particleCount);
        const sizesArray = new Float32Array(particleCount);

        for (let i = 0; i < particleCount; i++) {
            offsetsArray[i] = i / particleCount;
            speedsArray[i] = 0.5 + Math.random() * 0.2;
            sizesArray[i] = Math.random();
        }

        return {
            offsets: offsetsArray,
            speeds: speedsArray,
            sizes: sizesArray
        };
    }, []);

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uProgress: { value: 1 }
    }), []);

    useFrame((state, delta) => {
        if (pointsRef.current) {
            const material = pointsRef.current.material as THREE.ShaderMaterial;
            material.uniforms.uTime.value = state.clock.elapsedTime;

            const targetProgress = mode === TreeMode.FORMED ? 1 : 0;
            material.uniforms.uProgress.value = THREE.MathUtils.lerp(
                material.uniforms.uProgress.value,
                targetProgress,
                delta * 1.5
            );
        }
    });

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={particleCount}
                    array={new Float32Array(particleCount * 3)}
                    itemSize={3}
                />
                <bufferAttribute
                    attach="attributes-aOffset"
                    count={particleCount}
                    array={offsets}
                    itemSize={1}
                />
                <bufferAttribute
                    attach="attributes-aSpeed"
                    count={particleCount}
                    array={speeds}
                    itemSize={1}
                />
                <bufferAttribute
                    attach="attributes-aSize"
                    count={particleCount}
                    array={sizes}
                    itemSize={1}
                />
            </bufferGeometry>
            {/* @ts-ignore */}
            <shaderMaterial
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
};
