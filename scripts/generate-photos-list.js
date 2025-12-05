import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const photosDir = path.join(__dirname, '../public/photos');
const outputFile = path.join(__dirname, '../public/photos.json');

// Read all files in the photos directory
fs.readdir(photosDir, (err, files) => {
    if (err) {
        console.error('Error reading photos directory:', err);
        process.exit(1);
    }

    // Filter for image files only
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const photoFiles = files.filter(file => {
        const ext = path.extname(file).toLowerCase();
        return imageExtensions.includes(ext) && file !== '.gitkeep';
    });

    // Create the photos array with proper paths
    // Don't use encodeURIComponent here - let the browser handle it naturally
    const photos = photoFiles.map(file => `/photos/${file}`);

    // Write to photos.json
    fs.writeFileSync(outputFile, JSON.stringify(photos, null, 2));

    console.log(`✓ Generated photos.json with ${photos.length} photos`);
    photoFiles.forEach((file, i) => {
        console.log(`  ${i + 1}. ${file}`);
    });
});
