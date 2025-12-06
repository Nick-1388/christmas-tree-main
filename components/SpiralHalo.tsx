import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';

interface SpiralHaloProps {
    mode: TreeMode;
}

const vertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
uniform vec3 uColor;
uniform float uProgress;
varying vec2 vUv;

void main() {
    // Growth mask: smooth transition at the leading edge
    // vUv.x goes from 0 (start) to 1 (end) along the tube
    float alpha = 1.0 - smoothstep(uProgress - 0.1, uProgress, vUv.x);
    
    // Add a bright "head" glow at the tip of the growth
    float head = smoothstep(uProgress - 0.1, uProgress, vUv.x) * (1.0 - smoothstep(uProgress, uProgress + 0.01, vUv.x));
    
    // Mix base color with white tip
    vec3 finalColor = uColor + vec3(head * 0.5);

    gl_FragColor = vec4(finalColor, alpha);
}
`;

export const SpiralHalo: React.FC<SpiralHaloProps> = ({ mode }) => {
    const meshRef = useRef<THREE.Mesh>(null);
    const materialRef = useRef<THREE.ShaderMaterial>(null);
    const progressRef = useRef(0);

    // Create a smooth spiral curve
    const curve = useMemo(() => {
        const points: THREE.Vector3[] = [];

        // Tree Dimensions (Matched to Foliage.tsx)
        const TREE_HEIGHT = 12.0;
        const TREE_RADIUS = 5.0;
        const HALO_OFFSET = 0.8;

        const height = TREE_HEIGHT;
        const yOffset = 0.0;
        const rotations = 6.0;
        const pointCount = 150;

        for (let i = 0; i <= pointCount; i++) {
            const t = i / pointCount;
            const angle = t * Math.PI * 2 * rotations;

            // Linear height progress
            const y = yOffset + t * height;

            // Radius tapers exactly with the tree cone
            const currentTreeRadius = TREE_RADIUS * (1.0 - t);
            const radius = currentTreeRadius + HALO_OFFSET;

            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;

            points.push(new THREE.Vector3(x, y, z));
        }
        return new THREE.CatmullRomCurve3(points);
    }, []);

    const uniforms = useMemo(() => ({
        uColor: { value: new THREE.Color("#fffae0").multiplyScalar(1.5) },
        uProgress: { value: 0 }
    }), []);

    useFrame((state, delta) => {
        if (!meshRef.current || !materialRef.current) return;

        const isFormed = mode === TreeMode.FORMED;

        // Animate Growth Progress
        const targetProgress = isFormed ? 1.0 : 0.0;
        // Slower, more graceful growth (0.5 speed)
        progressRef.current = THREE.MathUtils.lerp(progressRef.current, targetProgress, delta * 0.5);
        materialRef.current.uniforms.uProgress.value = progressRef.current;

        // Hide completely when invisible to save resources
        meshRef.current.visible = progressRef.current > 0.01;

        // Gentle rotation - Rising effect
        if (isFormed) {
            meshRef.current.rotation.y -= 0.01;
        }
    });

    return (
        <mesh ref={meshRef} position={[0, 0, 0]} renderOrder={999}>
            <tubeGeometry args={[curve, 200, 0.08, 8, false]} />
            <shaderMaterial
                ref={materialRef}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                depthTest={true}
                toneMapped={false}
                side={THREE.FrontSide}
            />
        </mesh>
    );
};
