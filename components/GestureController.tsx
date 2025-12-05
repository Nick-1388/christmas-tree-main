
import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { TreeMode } from '../types';

interface GestureControllerProps {
  onModeChange: (mode: TreeMode) => void;
  currentMode: TreeMode;
  onHandPosition?: (x: number, y: number, detected: boolean) => void;
  isPhotoOpen: boolean;
  onOpenRandomPhoto: () => void;
  onNextPhoto: () => void;
  onClosePhoto: () => void;
  photoCount?: number;
}

export const GestureController: React.FC<GestureControllerProps> = ({
  onModeChange,
  currentMode,
  onHandPosition,
  isPhotoOpen,
  onOpenRandomPhoto,
  onNextPhoto,
  onClosePhoto,
  photoCount = 0
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [gestureStatus, setGestureStatus] = useState<string>("Initializing...");
  const [handPos, setHandPos] = useState<{ x: number; y: number } | null>(null);
  const lastModeRef = useRef<TreeMode>(currentMode);

  // Debounce logic refs
  const openFrames = useRef(0);
  const closedFrames = useRef(0);
  const pointingFrames = useRef(0);
  const CONFIDENCE_THRESHOLD = 5; // Number of consecutive frames to confirm gesture

  const angleHistory = useRef<number[]>([]);
  const lastGestureTime = useRef<number>(0);
  const GESTURE_COOLDOWN = 1000; // 1 second cooldown between photo actions
  const frameSkipCounter = useRef<number>(0);
  const FRAME_SKIP = 3; // Process every 3rd frame to reduce CPU load

  // Store latest props in a ref to avoid stale closures in the animation loop
  const propsRef = useRef<GestureControllerProps>({
    onModeChange,
    currentMode,
    onHandPosition,
    isPhotoOpen,
    onOpenRandomPhoto,
    onNextPhoto,
    onClosePhoto,
    photoCount
  });

  // Update ref when props change
  useEffect(() => {
    propsRef.current = {
      onModeChange,
      currentMode,
      onHandPosition,
      isPhotoOpen,
      onOpenRandomPhoto,
      onNextPhoto,
      onClosePhoto,
      photoCount
    };
  }, [onModeChange, currentMode, onHandPosition, isPhotoOpen, onOpenRandomPhoto, onNextPhoto, onClosePhoto, photoCount]);

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setupMediaPipe = async () => {
      try {
        // Use jsDelivr CDN (accessible in China)
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );

        // Use local model file to avoid loading from Google Storage (blocked in China)
        // Model file should be downloaded using: npm run download-model or download-model.bat/.sh
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: import.meta.env.BASE_URL + 'models/hand_landmarker.task',
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });

        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
        console.warn("Gesture control is unavailable. The app will still work without it.");
        setGestureStatus("Gesture control unavailable");
        // Don't block the app if gesture control fails
      }
    };

    const startWebcam = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 160, height: 120, facingMode: "user" }
          });

          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.addEventListener("loadeddata", predictWebcam);
            setIsLoaded(true);
            setGestureStatus("Waiting for hand...");
          }
        } catch (err) {
          console.error("Error accessing webcam:", err);
          setGestureStatus("Permission Denied");
        }
      }
    };

    const drawHandSkeleton = (landmarks: any[]) => {
      if (!canvasRef.current || !videoRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Set canvas size to match video
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Hand connections (MediaPipe hand model)
      const connections = [
        // Thumb
        [0, 1], [1, 2], [2, 3], [3, 4],
        // Index finger
        [0, 5], [5, 6], [6, 7], [7, 8],
        // Middle finger
        [0, 9], [9, 10], [10, 11], [11, 12],
        // Ring finger
        [0, 13], [13, 14], [14, 15], [15, 16],
        // Pinky
        [0, 17], [17, 18], [18, 19], [19, 20],
        // Palm
        [5, 9], [9, 13], [13, 17]
      ];

      // Draw connections (lines)
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#D4AF37'; // Gold color
      connections.forEach(([start, end]) => {
        const startPoint = landmarks[start];
        const endPoint = landmarks[end];

        ctx.beginPath();
        ctx.moveTo(startPoint.x * canvas.width, startPoint.y * canvas.height);
        ctx.lineTo(endPoint.x * canvas.width, endPoint.y * canvas.height);
        ctx.stroke();
      });

      // Draw landmarks (points)
      landmarks.forEach((landmark, index) => {
        const x = landmark.x * canvas.width;
        const y = landmark.y * canvas.height;

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, 2 * Math.PI);

        // Use green for all points
        ctx.fillStyle = '#228B22'; // Forest green color
        ctx.fill();

        // Add outline
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      });
    };

    const predictWebcam = () => {
      if (!handLandmarker || !videoRef.current) return;

      // Frame skipping for performance - only process every Nth frame
      frameSkipCounter.current++;
      if (frameSkipCounter.current % FRAME_SKIP !== 0) {
        animationFrameId = requestAnimationFrame(predictWebcam);
        return;
      }

      const startTimeMs = performance.now();
      if (videoRef.current.videoWidth > 0) { // Ensure video is ready
        const result = handLandmarker.detectForVideo(videoRef.current, startTimeMs);

        if (result.landmarks && result.landmarks.length > 0) {
          const landmarks = result.landmarks[0];
          drawHandSkeleton(landmarks);
          detectGesture(landmarks);
        } else {
          setGestureStatus("No hand detected");
          setHandPos(null); // Clear hand position when no hand detected
          if (onHandPosition) {
            onHandPosition(0.5, 0.5, false); // No hand detected
          }
          // Clear canvas when no hand detected
          if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            }
          }
          // Reset counters if hand is lost? 
          // Better to keep them to prevent flickering if hand blips out for 1 frame
          openFrames.current = Math.max(0, openFrames.current - 1);
          closedFrames.current = Math.max(0, closedFrames.current - 1);
        }
      }

      animationFrameId = requestAnimationFrame(predictWebcam);
    };

    const detectGesture = (landmarks: any[]) => {
      const now = Date.now();

      // 0 is Wrist
      // Tips: 8 (Index), 12 (Middle), 16 (Ring), 20 (Pinky)
      // Bases (MCP): 5, 9, 13, 17

      const wrist = landmarks[0];

      // Calculate palm center
      const palmCenterX = (landmarks[0].x + landmarks[5].x + landmarks[9].x + landmarks[13].x + landmarks[17].x) / 5;
      const palmCenterY = (landmarks[0].y + landmarks[5].y + landmarks[9].y + landmarks[13].y + landmarks[17].y) / 5;

      setHandPos({ x: palmCenterX, y: palmCenterY });
      setHandPos({ x: palmCenterX, y: palmCenterY });
      if (propsRef.current.onHandPosition) {
        propsRef.current.onHandPosition(palmCenterX, palmCenterY, true);
      }

      const fingerTips = [8, 12, 16, 20];
      const fingerBases = [5, 9, 13, 17];

      let extendedFingers = 0;
      const isFingerExtended = [false, false, false, false]; // Index, Middle, Ring, Pinky

      for (let i = 0; i < 4; i++) {
        const tip = landmarks[fingerTips[i]];
        const base = landmarks[fingerBases[i]];
        const distTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
        const distBase = Math.hypot(base.x - wrist.x, base.y - wrist.y);

        // Relaxed threshold for extension (was 1.5)
        if (distTip > distBase * 1.3) {
          extendedFingers++;
          isFingerExtended[i] = true;
        }
      }

      // Thumb check
      const thumbTip = landmarks[4];
      const thumbBase = landmarks[2];
      const distThumbTip = Math.hypot(thumbTip.x - wrist.x, thumbTip.y - wrist.y);
      const distThumbBase = Math.hypot(thumbBase.x - wrist.x, thumbBase.y - wrist.y);
      let isThumbExtended = false;
      if (distThumbTip > distThumbBase * 1.2) {
        extendedFingers++;
        isThumbExtended = true;
      }

      // Gesture Recognition
      // Relaxed: Allow thumb to be extended while pointing (natural pointing gesture)
      const isIndexOnly = isFingerExtended[0] && !isFingerExtended[1] && !isFingerExtended[2] && !isFingerExtended[3];
      const isFist = extendedFingers <= 1; // Allow thumb or one finger to be loose
      const isOpenHand = extendedFingers >= 4;

      // --- Photo Control Logic ---

      // Wave Detection (Only if Index is pointing)
      let isWaving = false;
      if (isIndexOnly) {
        const indexTip = landmarks[8];
        const indexBase = landmarks[5];
        // Calculate angle of index finger (in radians)
        const angle = Math.atan2(indexTip.y - indexBase.y, indexTip.x - indexBase.x);

        angleHistory.current.push(angle);
        if (angleHistory.current.length > 15) { // Keep last ~0.5 second (assuming 30fps)
          angleHistory.current.shift();
        }

        // Check for wave (significant change in angle)
        if (angleHistory.current.length > 10) {
          const maxAngle = Math.max(...angleHistory.current);
          const minAngle = Math.min(...angleHistory.current);
          // 10 degrees is approx 0.17 radians
          if ((maxAngle - minAngle) > 0.25) { // Using 0.25 rad (~14 deg) for robustness
            isWaving = true;
          }
        }
      } else {
        angleHistory.current = []; // Reset if not pointing
      }

      if (propsRef.current.isPhotoOpen) {
        // Priority: Close Photo (Fist or Open Hand)
        if (isFist || isOpenHand) {
          if (now - lastGestureTime.current > GESTURE_COOLDOWN) {
            setGestureStatus("Closing Photo");
            propsRef.current.onClosePhoto();
            lastGestureTime.current = now;
          }
        }
        // Next Photo (Wave)
        else if (isIndexOnly && isWaving) {
          if (now - lastGestureTime.current > GESTURE_COOLDOWN) {
            setGestureStatus("Next Photo");
            propsRef.current.onNextPhoto();
            lastGestureTime.current = now;
            angleHistory.current = []; // Reset wave history
          }
        }
      } else {
        // Photo is Closed - Tree Control & Open Photo

        // Open Photo (Index Only, Stable)
        // Open Photo (Index Only, Stable)
        if (isIndexOnly && !isWaving) {
          pointingFrames.current++;
          setGestureStatus(`Pointing... ${pointingFrames.current}`);

          // Require holding for ~5 frames (0.15s) to ensure it's intentional and stable
          if (pointingFrames.current > 5) {
            if (now - lastGestureTime.current > GESTURE_COOLDOWN) {
              setGestureStatus("Opening Photo");
              console.log("Triggering onOpenRandomPhoto");
              // Use setTimeout to break out of the animation frame loop and ensure state update happens
              setTimeout(() => {
                propsRef.current.onOpenRandomPhoto();
              }, 0);
              lastGestureTime.current = now;
              pointingFrames.current = 0;
            }
          }
        } else {
          pointingFrames.current = 0;

          if (isOpenHand) {
            openFrames.current++;
            closedFrames.current = 0;
            setGestureStatus("Detected: OPEN (Unleash)");
            if (openFrames.current > CONFIDENCE_THRESHOLD) {
              if (lastModeRef.current !== TreeMode.CHAOS) {
                lastModeRef.current = TreeMode.CHAOS;
                propsRef.current.onModeChange(TreeMode.CHAOS);
              }
            }
          } else if (isFist) {
            closedFrames.current++;
            openFrames.current = 0;
            setGestureStatus("Detected: CLOSED (Restore)");
            if (closedFrames.current > CONFIDENCE_THRESHOLD) {
              if (lastModeRef.current !== TreeMode.FORMED) {
                lastModeRef.current = TreeMode.FORMED;
                propsRef.current.onModeChange(TreeMode.FORMED);
              }
            }
          } else {
            setGestureStatus(`... Fingers: ${extendedFingers} [${isFingerExtended.map(b => b ? '1' : '0').join('')}] (Photos: ${photoCount})`);
            openFrames.current = 0;
            closedFrames.current = 0;
          }
        }
      }
    };

    setupMediaPipe();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (handLandmarker) handLandmarker.close();
    };
  }, []); // Empty dependency array - we use propsRef for latest values

  // Sync ref with prop updates to prevent overriding in closure
  useEffect(() => {
    lastModeRef.current = currentMode;
  }, [currentMode]);

  return (
    <div className="absolute top-2 right-2 z-50 pointer-events-none opacity-0">
      {/* Camera preview and Debug Info - Hidden but still running */}
      <div className="relative w-32 h-24 bg-black/50 rounded-lg overflow-hidden border border-[#D4AF37]/30">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover opacity-50"
        />

        {/* Canvas for hand skeleton overlay */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Status Text */}
        <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-[#D4AF37] text-[10px] p-1 text-center font-mono truncate">
          {gestureStatus}
        </div>
      </div>
    </div>
  );
};
