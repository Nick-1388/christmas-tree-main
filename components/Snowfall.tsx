import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = `
  uniform float uTime;
  attribute float aScale;
  attribute float aSpeed;
  attribute vec3 aRandomness;
  
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    
    // Falling animation
    // Reset height when it goes below a certain point
    float fallSpeed = 1.0 + aSpeed;
    float y = pos.y - uTime * fallSpeed;
    
    // Wrap around height (e.g., from 20 to -10)
    float heightRange = 30.0;
    float yOffset = 10.0;
    pos.y = mod(y + yOffset, heightRange) - 10.0;
    
    // Horizontal sway based on time and randomness
    pos.x += sin(uTime * 0.5 + aRandomness.x) * 0.5;
    pos.z += cos(uTime * 0.3 + aRandomness.z) * 0.5;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    // Size attenuation
    gl_PointSize = aScale * (200.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
    
    // Fade out near bottom
    float bottomThreshold = -8.0;
    vAlpha = smoothstep(bottomThreshold, bottomThreshold + 2.0, pos.y);
  }
`;

const fragmentShader = `
  varying float vAlpha;

  void main() {
    // Soft round particle
    float r = distance(gl_PointCoord, vec2(0.5));
    if (r > 0.5) discard;
    
    // Soft edge
    float glow = 1.0 - (r * 2.0);
    glow = pow(glow, 1.5);
    
    gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha * glow * 0.8);
  }
`;

export const Snowfall: React.FC = React.memo(() => {
    const pointsRef = useRef<THREE.Points>(null);
    const count = 1000; // Number of snowflakes (reduced for performance)

    const { positions, scales, speeds, randomness } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const scales = new Float32Array(count);
        const speeds = new Float32Array(count);
        const randomness = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
            // Random position in a large volume around the tree
            positions[i * 3] = (Math.random() - 0.5) * 40;     // x: -20 to 20 (increased)
            positions[i * 3 + 1] = (Math.random() - 0.5) * 30; // y: -15 to 15
            positions[i * 3 + 2] = (Math.random() - 0.5) * 40; // z: -20 to 20 (increased)

            scales[i] = Math.random();
            speeds[i] = Math.random();

            randomness[i * 3] = Math.random() * Math.PI;
            randomness[i * 3 + 1] = Math.random() * Math.PI;
            randomness[i * 3 + 2] = Math.random() * Math.PI;
        }

        return { positions, scales, speeds, randomness };
    }, []);

    const uniforms = useMemo(() => ({
        uTime: { value: 0 }
    }), []);

    useFrame((state) => {
        if (pointsRef.current) {
            const material = pointsRef.current.material as THREE.ShaderMaterial;
            material.uniforms.uTime.value = state.clock.elapsedTime;
        }
    });

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={count}
                    array={positions}
                    itemSize={3}
                />
                <bufferAttribute
                    attach="attributes-aScale"
                    count={count}
                    array={scales}
                    itemSize={1}
                />
                <bufferAttribute
                    attach="attributes-aSpeed"
                    count={count}
                    array={speeds}
                    itemSize={1}
                />
                <bufferAttribute
                    attach="attributes-aRandomness"
                    count={count}
                    array={randomness}
                    itemSize={3}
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
});
