import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';

interface PerformanceStats {
    fps: number;
    frameTime: number;
    memory?: number;
}

// This component runs INSIDE the Canvas and collects performance data
export const PerformanceDataCollector: React.FC<{ onStatsUpdate: (stats: PerformanceStats) => void }> = ({ onStatsUpdate }) => {
    const frameCount = useRef(0);
    const lastTime = useRef(performance.now());
    const fpsHistory = useRef<number[]>([]);

    useFrame(() => {
        frameCount.current++;
        const currentTime = performance.now();
        const elapsed = currentTime - lastTime.current;

        // Update stats every 500ms
        if (elapsed >= 500) {
            const fps = Math.round((frameCount.current / elapsed) * 1000);
            const frameTime = elapsed / frameCount.current;

            fpsHistory.current.push(fps);
            if (fpsHistory.current.length > 10) {
                fpsHistory.current.shift();
            }

            const avgFps = Math.round(
                fpsHistory.current.reduce((a, b) => a + b, 0) / fpsHistory.current.length
            );

            // Get memory usage if available
            const memory = (performance as any).memory?.usedJSHeapSize
                ? Math.round((performance as any).memory.usedJSHeapSize / 1048576)
                : undefined;

            onStatsUpdate({ fps: avgFps, frameTime: Math.round(frameTime * 100) / 100, memory });

            frameCount.current = 0;
            lastTime.current = currentTime;
        }
    });

    return null; // This component doesn't render anything in the 3D scene
};

// This component renders OUTSIDE the Canvas and displays the UI
export const PerformanceDisplay: React.FC<{ stats: PerformanceStats; visible: boolean }> = ({ stats, visible }) => {
    if (!visible) return null;

    const getFpsColor = (fps: number) => {
        if (fps >= 55) return '#00ff00';
        if (fps >= 30) return '#ffaa00';
        return '#ff0000';
    };

    return (
        <div className="absolute top-2 left-2 z-50 bg-black/80 text-white p-3 rounded-lg font-mono text-xs border border-[#D4AF37]/30 pointer-events-none">
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <span className="text-[#D4AF37]">FPS:</span>
                    <span style={{ color: getFpsColor(stats.fps) }} className="font-bold">
                        {stats.fps}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-[#D4AF37]">Frame:</span>
                    <span className="text-white">{stats.frameTime}ms</span>
                </div>
                {stats.memory && (
                    <div className="flex items-center gap-2">
                        <span className="text-[#D4AF37]">Memory:</span>
                        <span className="text-white">{stats.memory}MB</span>
                    </div>
                )}
                <div className="mt-2 pt-2 border-t border-[#D4AF37]/30 text-[10px] text-gray-400">
                    <div>Particles: 8000</div>
                    <div>Ornaments: 400</div>
                </div>
            </div>
        </div>
    );
};

export const PerformanceToggle: React.FC<{ onToggle: (visible: boolean) => void }> = ({ onToggle }) => {
    const [visible, setVisible] = useState(false);

    const handleToggle = () => {
        const newVisible = !visible;
        setVisible(newVisible);
        onToggle(newVisible);
    };

    return (
        <button
            onClick={handleToggle}
            className="absolute bottom-20 left-2 z-50 bg-black/60 hover:bg-black/80 text-[#D4AF37] px-3 py-2 rounded-lg font-mono text-xs border border-[#D4AF37]/30 transition-colors"
            title="Toggle Performance Stats"
        >
            {visible ? '📊 Hide Stats' : '📊 Show Stats'}
        </button>
    );
};
