
import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import { Experience } from './components/Experience';
import { UIOverlay } from './components/UIOverlay';
import { GestureController } from './components/GestureController';
import { PhotoViewer } from './components/PhotoViewer';
import { BackgroundMusic } from './components/BackgroundMusic';
import { PerformanceToggle, PerformanceDisplay } from './components/PerformanceMonitor';
import { TreeMode } from './types';

// Simple Error Boundary to catch 3D resource loading errors (like textures)
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Error loading 3D scene:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // You can customize this fallback UI
      return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 text-[#D4AF37] font-serif p-8 text-center">
          <div>
            <h2 className="text-2xl mb-2">Something went wrong</h2>
            <p className="opacity-70">A resource failed to load (likely a missing image). Check the console for details.</p>
            <button
              onClick={() => this.setState({ hasError: false })}
              className="mt-4 px-4 py-2 border border-[#D4AF37] hover:bg-[#D4AF37] hover:text-black transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  const [mode, setMode] = useState<TreeMode>(TreeMode.FORMED);
  const [handPosition, setHandPosition] = useState<{ x: number; y: number; detected: boolean }>({ x: 0.5, y: 0.5, detected: false });
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [showPerformance, setShowPerformance] = useState<boolean>(false);
  const [performanceStats, setPerformanceStats] = useState<{ fps: number; frameTime: number; memory?: number }>({ fps: 60, frameTime: 16.67 });

  // Load photos from the photos folder automatically
  React.useEffect(() => {
    // Fetch the photo list from photos.json
    fetch(import.meta.env.BASE_URL + 'photos.json')
      .then(response => response.json())
      .then(photoUrls => {
        console.log(`Loaded ${photoUrls.length} photos from photos.json`);
        setUploadedPhotos(photoUrls);
      })
      .catch(error => {
        console.error('Error loading photos.json:', error);
        // Fallback to empty array if photos.json doesn't exist
        setUploadedPhotos([]);
      });
  }, []);

  const toggleMode = () => {
    setMode((prev) => (prev === TreeMode.FORMED ? TreeMode.CHAOS : TreeMode.FORMED));
  };

  const handleHandPosition = (x: number, y: number, detected: boolean) => {
    setHandPosition({ x, y, detected });
  };

  const handlePhotoClick = (url: string) => {
    setSelectedPhoto(url);
  };

  const handleClosePhoto = () => {
    setSelectedPhoto(null);
  };

  const handleOpenRandomPhoto = () => {
    console.log("handleOpenRandomPhoto called. Photos:", uploadedPhotos.length);
    if (uploadedPhotos.length > 0) {
      const randomIndex = Math.floor(Math.random() * uploadedPhotos.length);
      const photo = uploadedPhotos[randomIndex];
      console.log("Selected photo:", photo);
      setSelectedPhoto(photo);
    } else {
      console.warn("No photos to open");
    }
  };

  const handleNextPhoto = () => {
    if (uploadedPhotos.length > 0) {
      let nextPhoto = selectedPhoto;
      // Try to pick a different photo
      if (uploadedPhotos.length > 1) {
        let attempts = 0;
        while ((nextPhoto === selectedPhoto || nextPhoto === null) && attempts < 10) {
          const randomIndex = Math.floor(Math.random() * uploadedPhotos.length);
          nextPhoto = uploadedPhotos[randomIndex];
          attempts++;
        }
      } else {
        nextPhoto = uploadedPhotos[0];
      }
      setSelectedPhoto(nextPhoto);
    }
  };

  return (
    <div className="w-full h-screen relative bg-gradient-to-b from-black via-[#001a0d] to-[#0a2f1e]">
      <ErrorBoundary>
        <Canvas
          dpr={[1, 1]}
          camera={{ position: [0, 4, 25], fov: 45 }}
          gl={{ antialias: false, stencil: false, alpha: false, powerPreference: "high-performance" }}
          performance={{ min: 0.5 }}
        >
          <Suspense fallback={null}>
            <Experience
              mode={mode}
              handPosition={handPosition}
              uploadedPhotos={uploadedPhotos}
              onPhotoClick={handlePhotoClick}
              onStatsUpdate={showPerformance ? setPerformanceStats : undefined}
            />
          </Suspense>
        </Canvas>
      </ErrorBoundary>

      <Loader
        containerStyles={{ background: '#000' }}
        innerStyles={{ width: '300px', height: '10px', background: '#333' }}
        barStyles={{ background: '#D4AF37', height: '10px' }}
        dataStyles={{ color: '#D4AF37', fontFamily: 'Cinzel' }}
      />

      <UIOverlay mode={mode} onToggle={toggleMode} />

      {/* Performance Monitor Display */}
      <PerformanceDisplay stats={performanceStats} visible={showPerformance} />

      {/* Performance Monitor Toggle */}
      <PerformanceToggle onToggle={setShowPerformance} />

      {/* Gesture Control Module */}
      <GestureController
        currentMode={mode}
        onModeChange={setMode}
        onHandPosition={handleHandPosition}
        isPhotoOpen={selectedPhoto !== null}
        onOpenRandomPhoto={handleOpenRandomPhoto}
        onNextPhoto={handleNextPhoto}
        onClosePhoto={handleClosePhoto}
        photoCount={uploadedPhotos.length}
      />

      {/* Photo Viewer */}
      <PhotoViewer photoUrl={selectedPhoto} onClose={handleClosePhoto} />

      {/* Background Music */}
      <BackgroundMusic />
    </div>
  );
}
