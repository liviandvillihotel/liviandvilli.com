// processes verified real livi & villi hotel photos into web-optimized webp files
// and generates honest bedroom interior placeholders until room photos are ready
// rooftop terrace photo is intentionally excluded until that space is open to guests

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const uploadDir =
  'C:/Users/chath/.gemini/antigravity/brain/c78105d6-9d1c-4913-b5e9-45bdbc5d3dea/.user_uploaded';
const outDir = path.join(process.cwd(), 'images', 'hotel');

await fs.mkdir(outDir, { recursive: true });

// curated real hotel photographs (strictly excluding unfinished rooftop and car license plates)
const realPhotos = [
  {
    src: 'media_1798349574898_fc8a8b01.jpg',
    out: 'evening-veranda-hero.webp',
    width: 1280,
    height: 820,
    position: 'center',
    modulate: { brightness: 1.04, saturation: 1.06 },
  },
  {
    src: 'media_1798373468094_ed6d5edc.jpg',
    out: 'interior-staircase-landing.webp',
    width: 960,
    height: 1200,
    position: 'center',
    modulate: { brightness: 1.03, saturation: 1.03 },
  },
  {
    src: 'media_1798349496168_db625eb3.jpg',
    out: 'daytime-balcony-facade.webp',
    width: 1200,
    height: 900,
    position: 'top',
    modulate: { brightness: 1.02, saturation: 1.04 },
  },
  {
    src: 'media_1798373468018_ab2b070f.jpg',
    out: 'morning-garden-balcony.webp',
    width: 1200,
    height: 900,
    position: 'center',
    modulate: { brightness: 1.02, saturation: 1.04 },
  },
  {
    src: 'media_1798349496253_6840f88d.jpg',
    out: 'bamboo-courtyard-pathway.webp',
    width: 1200,
    height: 900,
    position: 'center',
    modulate: { brightness: 1.02, saturation: 1.04 },
  },
  {
    src: 'media_1798373468127_a4ff5d45.jpg',
    out: 'upper-teak-corridor.webp',
    width: 960,
    height: 1200,
    position: 'center',
    modulate: { brightness: 1.03, saturation: 1.03 },
  },
  {
    src: 'media_1798349574928_c79b5c29.jpg',
    out: 'evening-bamboo-terrace.webp',
    width: 960,
    height: 1200,
    position: 'center',
    modulate: { brightness: 1.06, saturation: 1.05 },
  },
  {
    // uses the upper-angled entrance photo that frames the facade & gate without showing any vehicle plate
    src: 'media_1798373468124_d2f46a13.jpg',
    out: 'street-entrance-facade.webp',
    width: 1200,
    height: 900,
    position: 'top',
    modulate: { brightness: 1.02, saturation: 1.04 },
  },
];

for (const job of realPhotos) {
  const info = await sharp(path.join(uploadDir, job.src))
    .rotate()
    .resize(job.width, job.height, { fit: 'cover', position: job.position })
    .modulate(job.modulate)
    .sharpen({ sigma: 0.85 })
    .webp({ quality: 86 })
    .toFile(path.join(outDir, job.out));

  console.log(`saved ${job.out} (${info.width}x${info.height}, ${(info.size / 1024).toFixed(1)} kb)`);
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeRoomPlaceholder({ kicker, title, status, dark = false }) {
  const width = 1200;
  const height = 900;
  const bg = dark ? '#3E2A36' : '#ECE2DC';
  const stroke = dark ? '#F2E9E4' : '#5E4B4F';
  const text = dark ? '#F2E9E4' : '#3E2A36';
  const muted = dark ? '#D4C7C1' : '#5E4B4F';
  const accent = dark ? '#7FA8D6' : '#D84F57';

  return Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${height}" fill="${bg}" />
      <rect x="34" y="34" width="${width - 68}" height="${height - 68}" fill="none" stroke="${stroke}" stroke-opacity="0.22" stroke-width="1" />
      <path d="M 465 650 L 465 360 A 135 135 0 0 1 735 360 L 735 650" fill="none" stroke="${stroke}" stroke-opacity="0.24" stroke-width="1.2" />
      <line x1="530" y1="690" x2="670" y2="690" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.2" />
      <text x="600" y="732" text-anchor="middle" fill="${muted}" font-family="system-ui, sans-serif" font-size="14" letter-spacing="4">${escapeXml(kicker.toUpperCase())}</text>
      <text x="600" y="772" text-anchor="middle" fill="${text}" font-family="Georgia, serif" font-size="32">${escapeXml(title)}</text>
      <text x="600" y="806" text-anchor="middle" fill="${muted}" font-family="system-ui, sans-serif" font-size="13" letter-spacing="1.4">${escapeXml(status)}</text>
    </svg>
  `);
}

const roomPlaceholders = [
  {
    out: 'room-1-placeholder.webp',
    kicker: 'room 01 · open for stays',
    title: 'Guest Room One',
    status: 'Interior photography coming soon — ask on WhatsApp for current room photos',
    dark: false,
  },
  {
    out: 'room-2-placeholder.webp',
    kicker: 'room 02 · opening soon',
    title: 'Guest Room Two',
    status: 'Currently being prepared for upcoming guests',
    dark: false,
  },
  {
    out: 'room-3-placeholder.webp',
    kicker: 'room 03 · opening soon',
    title: 'Guest Room Three',
    status: 'Currently being prepared for upcoming guests',
    dark: true,
  },
];

for (const room of roomPlaceholders) {
  const info = await sharp(makeRoomPlaceholder(room))
    .webp({ quality: 90 })
    .toFile(path.join(outDir, room.out));
  console.log(`saved ${room.out} (${info.width}x${info.height}, ${(info.size / 1024).toFixed(1)} kb)`);
}
