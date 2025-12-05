import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const bgmDir = path.join(__dirname, '..', 'public', 'BGM');
const outputFile = path.join(__dirname, '..', 'public', 'bgm.json');

// Ensure BGM directory exists
if (!fs.existsSync(bgmDir)) {
    fs.mkdirSync(bgmDir, { recursive: true });
    console.log('Created BGM directory');
}

// Read all audio files from BGM directory
const audioExtensions = ['.mp3', '.wav', '.ogg', '.m4a', '.aac'];
const files = fs.readdirSync(bgmDir);
const audioFiles = files
    .filter(file => {
        const ext = path.extname(file).toLowerCase();
        return audioExtensions.includes(ext);
    })
    .map(file => `/BGM/${file}`);

// Write to bgm.json
fs.writeFileSync(outputFile, JSON.stringify(audioFiles, null, 2));

console.log(`Generated bgm.json with ${audioFiles.length} audio file(s)`);
if (audioFiles.length > 0) {
    console.log('Audio files found:');
    audioFiles.forEach(file => console.log(`  - ${file}`));
} else {
    console.log('No audio files found in public/BGM directory');
    console.log('Supported formats: .mp3, .wav, .ogg, .m4a, .aac');
}
