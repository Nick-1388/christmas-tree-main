import React from 'react';
import * as THREE from 'three';

interface GiftBoxProps {
    color: THREE.Color;
}

export const GiftBox: React.FC<GiftBoxProps> = ({ color }) => {
    return (
        <group>
            {/* Main box */}
            <mesh>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    color={color}
                    roughness={0.4}
                    metalness={0.2}
                />
            </mesh>

            {/* Vertical ribbon */}
            <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.15, 1.05, 1.05]} />
                <meshStandardMaterial
                    color="#D4AF37"
                    roughness={0.3}
                    metalness={0.7}
                />
            </mesh>

            {/* Horizontal ribbon */}
            <mesh position={[0, 0, 0]}>
                <boxGeometry args={[1.05, 1.05, 0.15]} />
                <meshStandardMaterial
                    color="#D4AF37"
                    roughness={0.3}
                    metalness={0.7}
                />
            </mesh>

            {/* Bow on top - center sphere */}
            <mesh position={[0, 0.6, 0]}>
                <sphereGeometry args={[0.2, 8, 8]} />
                <meshStandardMaterial
                    color="#D4AF37"
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>

            {/* Bow loops - left */}
            <mesh position={[-0.25, 0.6, 0]} rotation={[0, 0, Math.PI / 4]}>
                <torusGeometry args={[0.15, 0.06, 8, 12]} />
                <meshStandardMaterial
                    color="#D4AF37"
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>

            {/* Bow loops - right */}
            <mesh position={[0.25, 0.6, 0]} rotation={[0, 0, -Math.PI / 4]}>
                <torusGeometry args={[0.15, 0.06, 8, 12]} />
                <meshStandardMaterial
                    color="#D4AF37"
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>
        </group>
    );
};
