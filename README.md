# 🎄 Interactive 3D Christmas Tree

An immersive, high-fidelity 3D Christmas tree experience featuring interactive photo memories, background music, hand gesture control, and luxurious aesthetics.

## 📝 Prompt for AI Generation

Want to recreate this? Copy and paste the following prompt into **Google AI Studio (Gemini 2.0 Pro)** or **Claude 3.5 Sonnet**:

```markdown
**Role:** Expert 3D Creative Developer (React 19, R3F, TypeScript).

**Objective:** Build a "Grand Luxury Interactive Christmas Tree" high-fidelity 3D web app.
**Aesthetics:** "Trump-style" luxury. Deep emerald green & high-gloss gold. Cinematic bloom/glow.

**Tech Stack:** 
- React 19, TypeScript, Vite
- React Three Fiber, Drei, Postprocessing
- Tailwind CSS
- MediaPipe (for hand tracking)

**Core Logic & Architecture:**
1.  **State Machine:** Two states: `CHAOS` (scattered parts) and `FORMED` (assembled tree). Smooth Lerp transition between them.
2.  **Dual-Position System:** Every element (needles, ornaments) has:
    - `ChaosPosition`: Random spherical distribution.
    - `TargetPosition`: Precise cone shape coordinates.
3.  **Foliage System:** 12,000+ particles using `THREE.Points` with custom ShaderMaterial for twinkling emerald effect.
4.  **Ornaments:** InstancedMesh for performance. Gold/Red spheres and gift boxes. Different physics weights for animation.

**Key Features to Implement:**
1.  **Interactive Polaroids:** 
    - Hang polaroid-style photos on the tree.
    - **Smart Captions:** Read the filename (e.g., "My Family.jpg") and display it as a handwritten caption on the photo frame using a cursive font.
    - Click to zoom/enlarge photo.
2.  **Background Music Player:**
    - Auto-play soft Christmas jazz/bgm on load.
    - Floating UI widget in bottom-right.
    - Support multi-track playlist with auto-looping.
3.  **Gesture Control (MediaPipe):**
    - Detect hand landmarks via webcam.
    - **Open Hand:** Trigger `CHAOS` mode (unleash).
    - **Closed Fist:** Trigger `FORMED` mode (assemble).
    - **Hand Movement:** Map X/Y position to camera rotation (orbit).

**Post-Processing:** 
- Bloom (Threshold 0.8, Intensity 1.5) for that magical golden glow.
- Vignette & subtle Noise for film look.
```

## ✨ Features

- **High-Fidelity 3D Visuals**: Built with React Three Fiber, featuring golden ornaments, sparkling lights, and cinematic bloom effects.
- **📸 Interactive Memories**: 
  - Photos hang on the tree like polaroids.
  - Click any photo to enlarge it.
  - **Smart Captions**: The filename of your photo automatically becomes the handwritten caption (e.g., `My Family.jpg` displays "My Family").
- **🎵 Background Music Player**: 
  - Integrated audio player with auto-play.
  - Supports multiple tracks with auto-looping.
  - Controls for play/pause and track skipping.
- **👋 Gesture Control**: 
  - Use your webcam to control the camera angle with hand movements.
  - **Open Hand**: Unleash chaos mode (elements scatter).
  - **Closed Fist**: Restore the tree form.
  - **Point Index Finger**: Open a random photo.
  - **Wave Index Finger**: Switch to next photo.
  - **Fist/Open Hand (when photo open)**: Close photo.
- **Easy Customization**: Simple scripts to automatically generate photo and music lists.

## 🛠️ Getting Started

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd christmas-tree
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```
   *Note: This will automatically download necessary AI models and generate the initial photo/music lists.*

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   - Navigate to `http://localhost:3010` (or the port shown in your terminal).

## 🎨 Customization

You can easily make this tree your own by adding your personal photos and music.

### 📸 Adding Photos
1. Place your images (`.jpg`, `.png`, `.webp`) in `public/photos/`.
2. Rename them to what you want the caption to say (e.g., `Merry Christmas.jpg`).
3. Run `npm run generate-photos` (or just `npm install`).

### 🎵 Adding Music
1. Place your audio files (`.mp3`, `.wav`, etc.) in `public/BGM/`.
2. Run `npm run generate-bgm` (or just `npm install`).

*For a detailed guide, please read [CUSTOMIZATION-README.md](CUSTOMIZATION-README.md).*

## 🎮 Controls

### Gesture Controls (Webcam)
**Tree Control:**
- **Move Hand**: Rotate camera view.
- **Open Hand**: Explode tree into chaos.
- **Close Fist**: Reform the tree.

**Photo Control:**
- **Point Index Finger (Hold Steady)**: Open a random photo from your collection.
- **Point & Wave Index Finger**: Switch to next random photo (when photo is open).
- **Open Hand or Fist**: Close the currently open photo.

### Mouse Controls
- **Click & Drag**: Rotate view.
- **Scroll**: Zoom in/out.
- **Click Photo on Tree**: Enlarge photo.

## 🛠️ Tech Stack
- React 19
- TypeScript
- React Three Fiber (Three.js)
- Tailwind CSS
- MediaPipe (for hand tracking)

## 🎅 Happy Holidays!

May your holidays be filled with order, joy, and a little bit of beautiful chaos! 🎄✨
