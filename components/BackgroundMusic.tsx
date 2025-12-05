import React, { useEffect, useRef, useState } from 'react';

export const BackgroundMusic: React.FC = () => {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioFiles, setAudioFiles] = useState<string[]>([]);
    const [currentTrack, setCurrentTrack] = useState(0);

    // Load audio files from bgm.json
    useEffect(() => {
        fetch(import.meta.env.BASE_URL + 'bgm.json')
            .then(response => response.json())
            .then(files => {
                console.log(`Loaded ${files.length} audio file(s) from bgm.json`);
                setAudioFiles(files);
            })
            .catch(error => {
                console.error('Error loading bgm.json:', error);
                setAudioFiles([]);
            });
    }, []);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || audioFiles.length === 0) return;

        // Set volume
        audio.volume = 0.4;

        // Listen to audio events to sync state
        const handlePlay = () => setIsPlaying(true);
        const handlePause = () => setIsPlaying(false);
        const handleEnded = () => {
            // Play next track if multiple files exist
            if (audioFiles.length > 1) {
                setCurrentTrack((prev) => (prev + 1) % audioFiles.length);
            }
        };

        audio.addEventListener('play', handlePlay);
        audio.addEventListener('pause', handlePause);
        audio.addEventListener('ended', handleEnded);

        // Try to autoplay
        const attemptAutoplay = async () => {
            try {
                await audio.play();
            } catch (err) {
                console.log("Autoplay blocked, waiting for user interaction");
                // Add one-time click listener to start playback
                const startOnClick = async () => {
                    try {
                        await audio.play();
                        document.removeEventListener('click', startOnClick);
                    } catch (e) {
                        console.error("Failed to play audio:", e);
                    }
                };
                document.addEventListener('click', startOnClick);
            }
        };

        attemptAutoplay();

        return () => {
            audio.removeEventListener('play', handlePlay);
            audio.removeEventListener('pause', handlePause);
            audio.removeEventListener('ended', handleEnded);
        };
    }, [audioFiles, currentTrack]);

    const togglePlay = async () => {
        const audio = audioRef.current;
        if (!audio) return;

        try {
            if (isPlaying) {
                audio.pause();
            } else {
                await audio.play();
            }
        } catch (err) {
            console.error("Error toggling audio:", err);
        }
    };

    const nextTrack = () => {
        if (audioFiles.length > 1) {
            setCurrentTrack((prev) => (prev + 1) % audioFiles.length);
        }
    };

    const previousTrack = () => {
        if (audioFiles.length > 1) {
            setCurrentTrack((prev) => (prev - 1 + audioFiles.length) % audioFiles.length);
        }
    };

    // Don't render if no audio files
    if (audioFiles.length === 0) {
        return null;
    }

    return (
        <div className="fixed bottom-10 right-10 z-50 pointer-events-auto flex flex-col gap-2 items-end">
            <audio
                ref={audioRef}
                src={audioFiles[currentTrack]}
                key={currentTrack}
                loop={audioFiles.length === 1}
            />

            {/* Track info */}
            {audioFiles.length > 0 && (
                <div className="bg-black/50 backdrop-blur-md border border-[#D4AF37] px-4 py-2 rounded-full text-[#D4AF37] text-xs font-serif">
                    {audioFiles.length > 1 ? `${currentTrack + 1} / ${audioFiles.length}` : '♪'}
                </div>
            )}

            {/* Controls */}
            <div className="flex gap-2">
                {/* Previous button (only show if multiple tracks) */}
                {audioFiles.length > 1 && (
                    <button
                        onClick={previousTrack}
                        className="group relative flex items-center justify-center w-10 h-10 rounded-full border border-[#D4AF37] bg-black/50 backdrop-blur-md text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black transition-all duration-300 hover:shadow-[0_0_15px_#D4AF37]"
                        title="上一首"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 16.811c0 .864-.933 1.405-1.683.977l-7.108-4.062a1.125 1.125 0 010-1.953l7.108-4.062A1.125 1.125 0 0121 8.688v8.123zM11.25 16.811c0 .864-.933 1.405-1.683.977l-7.108-4.062a1.125 1.125 0 010-1.953L9.567 7.71a1.125 1.125 0 011.683.977v8.123z" />
                        </svg>
                    </button>
                )}

                {/* Play/Pause button */}
                <button
                    onClick={togglePlay}
                    className="group relative flex items-center justify-center w-12 h-12 rounded-full border border-[#D4AF37] bg-black/50 backdrop-blur-md text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black transition-all duration-300 hover:shadow-[0_0_15px_#D4AF37]"
                    title={isPlaying ? "暂停音乐" : "播放音乐"}
                >
                    {isPlaying ? (
                        // Pause Icon
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
                        </svg>
                    ) : (
                        // Play Icon
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                        </svg>
                    )}
                </button>

                {/* Next button (only show if multiple tracks) */}
                {audioFiles.length > 1 && (
                    <button
                        onClick={nextTrack}
                        className="group relative flex items-center justify-center w-10 h-10 rounded-full border border-[#D4AF37] bg-black/50 backdrop-blur-md text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black transition-all duration-300 hover:shadow-[0_0_15px_#D4AF37]"
                        title="下一首"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.688c0-.864.933-1.405 1.683-.977l7.108 4.062a1.125 1.125 0 010 1.953l-7.108 4.062A1.125 1.125 0 013 16.81V8.688zM12.75 8.688c0-.864.933-1.405 1.683-.977l7.108 4.062a1.125 1.125 0 010 1.953l-7.108 4.062a1.125 1.125 0 01-1.683-.977V8.688z" />
                        </svg>
                    </button>
                )}
            </div>
        </div>
    );
};

