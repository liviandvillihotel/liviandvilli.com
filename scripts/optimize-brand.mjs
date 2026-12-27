import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const BRAND_DIR = path.join(ROOT, 'public', 'images', 'brand');
const OPT_DIR = path.join(BRAND_DIR, 'optimized');
const HOTEL_DIR = path.join(ROOT, 'public', 'images', 'hotel');
const PUBLIC_DIR = path.join(ROOT, 'public');

const SOURCES = {
  icon: path.join(BRAND_DIR, '1_Livi_and_Villi_Icon_Only_3000px_Transparent.png'),
  logoDark: path.join(BRAND_DIR, '2_Livi_and_Villi_Full_Logo_3000px_Transparent.png'),
  logoLight: path.join(BRAND_DIR, '2_Livi_and_Villi_Full_Logo_3000px_White_Text_Transparent.png'),
  favicon: path.join(BRAND_DIR, 'Favicon_Dark_Plum_512px.png'),
};

async function ensureDirs() {
  await fs.mkdir(OPT_DIR, { recursive: true });
  await fs.mkdir(HOTEL_DIR, { recursive: true });
}

async function optimizeBrandAssets() {
  // 1. Trimmed Icon Mark (preserving exact natural aspect ratio)
  const trimmedIconBuf = await sharp(SOURCES.icon).trim({ threshold: 10 }).toBuffer();
  const iconWebp = await sharp(trimmedIconBuf)
    .resize({ height: 220, withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(path.join(OPT_DIR, 'icon.webp'));
  await sharp(trimmedIconBuf)
    .resize({ height: 220, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OPT_DIR, 'icon.png'));

  // 2. Trimmed Full Logo (Dark Text for light ivory/white backgrounds)
  const trimmedDarkBuf = await sharp(SOURCES.logoDark).trim({ threshold: 10 }).toBuffer();
  const darkWebp = await sharp(trimmedDarkBuf)
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(path.join(OPT_DIR, 'logo-dark.webp'));
  await sharp(trimmedDarkBuf)
    .resize({ width: 640, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OPT_DIR, 'logo-dark.png'));

  // 3. Trimmed Full Logo (White Text for Deep Plum dark backgrounds)
  const trimmedLightBuf = await sharp(SOURCES.logoLight).trim({ threshold: 10 }).toBuffer();
  const lightWebp = await sharp(trimmedLightBuf)
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(path.join(OPT_DIR, 'logo-light.webp'));
  await sharp(trimmedLightBuf)
    .resize({ width: 640, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OPT_DIR, 'logo-light.png'));

  // 4. Favicons & Apple Touch Icon
  await sharp(SOURCES.favicon).resize(32, 32).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'favicon-32x32.png'));
  await sharp(SOURCES.favicon).resize(64, 64).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'favicon.png'));
  await sharp(SOURCES.favicon).resize(180, 180).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'apple-touch-icon.png'));
  await sharp(SOURCES.favicon).resize(192, 192).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'favicon-192x192.png'));

  // 5. Bespoke 1200x630 Open Graph / WhatsApp Preview Card
  const ogLogoBuf = await sharp(trimmedLightBuf)
    .resize({ height: 390, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
  const ogLogoMeta = await sharp(ogLogoBuf).metadata();

  const ogFrameSvg = Buffer.from(`
    <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="glow" cx="50%" cy="44%" r="55%">
          <stop offset="0%" stop-color="#4F3745" stop-opacity="0.7" />
          <stop offset="100%" stop-color="#3E2A36" stop-opacity="1" />
        </radialGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#glow)" />
      <rect x="34" y="34" width="1132" height="562" fill="none" stroke="#F2E9E4" stroke-opacity="0.22" stroke-width="1" />
      <rect x="44" y="44" width="1112" height="542" fill="none" stroke="#F2E9E4" stroke-opacity="0.1" stroke-width="1" />
      <line x1="420" y1="518" x2="780" y2="518" stroke="#D84F57" stroke-opacity="0.65" stroke-width="1" />
      <text x="600" y="552" text-anchor="middle" fill="#F2E9E4" fill-opacity="0.86" font-family="Georgia, serif" font-size="18" letter-spacing="6">WELIGAMA  ·  DOWN SOUTH  ·  SRI LANKA</text>
    </svg>
  `);

  const logoLeft = Math.round((1200 - (ogLogoMeta.width ?? 300)) / 2);
  const logoTop = Math.round((492 - (ogLogoMeta.height ?? 390)) / 2) + 22;

  await sharp(ogFrameSvg)
    .composite([{ input: ogLogoBuf, left: logoLeft, top: logoTop }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(OPT_DIR, 'og-image.png'));

  console.log('Optimized brand assets:');
  console.log(`  icon.webp:       ${iconWebp.width}x${iconWebp.height}`);
  console.log(`  logo-dark.webp:  ${darkWebp.width}x${darkWebp.height}`);
  console.log(`  logo-light.webp: ${lightWebp.width}x${lightWebp.height}`);
  console.log('  og-image.png:    1200x630');
}

function buildEditorialPlaceholderSvg({
  width,
  height,
  theme = 'ivory',
  kicker,
  title,
  subtitle,
  motif = 'arch',
}) {
  const palettes = {
    plum: {
      bgStart: '#3E2A36',
      bgEnd: '#2D1E27',
      line: '#F2E9E4',
      lineOpacity: 0.16,
      accent: '#D84F57',
      secondary: '#7FA8D6',
      text: '#F2E9E4',
      muted: '#D7C8C2',
    },
    ivory: {
      bgStart: '#EFE5DF',
      bgEnd: '#E5D8D0',
      line: '#5E4B4F',
      lineOpacity: 0.2,
      accent: '#D84F57',
      secondary: '#7FA8D6',
      text: '#3E2A36',
      muted: '#5E4B4F',
    },
    coastal: {
      bgStart: '#E8E3E1',
      bgEnd: '#D9E1E8',
      line: '#3E2A36',
      lineOpacity: 0.16,
      accent: '#7FA8D6',
      secondary: '#D84F57',
      text: '#3E2A36',
      muted: '#5E4B4F',
    },
  };

  const p = palettes[theme] ?? palettes.ivory;
  const cx = width / 2;
  const cy = height / 2;

  const motifs = {
    arch: `
      <path d="M ${cx - 170} ${height - 70} L ${cx - 170} ${cy - 40} A 170 170 0 0 1 ${cx + 170} ${cy - 40} L ${cx + 170} ${height - 70}"
            fill="none" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 1.4}" stroke-width="1.4" />
      <path d="M ${cx - 140} ${height - 70} L ${cx - 140} ${cy - 35} A 140 140 0 0 1 ${cx + 140} ${cy - 35} L ${cx + 140} ${height - 70}"
            fill="none" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 0.9}" stroke-width="1" />
      <circle cx="${cx}" cy="${cy - 92}" r="42" fill="${p.accent}" fill-opacity="0.12" />
      <circle cx="${cx}" cy="${cy - 92}" r="42" fill="none" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="1" />
    `,
    horizon: `
      <circle cx="${cx}" cy="${cy - 70}" r="68" fill="${p.secondary}" fill-opacity="0.18" />
      <circle cx="${cx}" cy="${cy - 70}" r="68" fill="none" stroke="${p.line}" stroke-opacity="${p.lineOpacity}" stroke-width="1" />
      <path d="M 90 ${cy + 58} Q ${cx * 0.5} ${cy + 34}, ${cx} ${cy + 58} T ${width - 90} ${cy + 58}"
            fill="none" stroke="${p.secondary}" stroke-opacity="0.48" stroke-width="1.5" />
      <path d="M 120 ${cy + 84} Q ${cx * 0.55} ${cy + 66}, ${cx} ${cy + 84} T ${width - 120} ${cy + 84}"
            fill="none" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 1.2}" stroke-width="1.1" />
    `,
    botanical: `
      <path d="M ${cx} ${cy + 115} C ${cx - 8} ${cy + 30}, ${cx - 42} ${cy - 20}, ${cx + 6} ${cy - 128}"
            fill="none" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 1.7}" stroke-width="1.5" />
      <path d="M ${cx - 2} ${cy - 18} C ${cx - 56} ${cy - 38}, ${cx - 72} ${cy - 92}, ${cx - 18} ${cy - 126} C ${cx + 16} ${cy - 92}, ${cx + 16} ${cy - 46}, ${cx - 2} ${cy - 18} Z"
            fill="${p.accent}" fill-opacity="0.1" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 1.3}" stroke-width="1.2" />
      <path d="M ${cx - 4} ${cy + 22} C ${cx + 42} ${cy - 8}, ${cx + 68} ${cy - 44}, ${cx + 56} ${cy - 86} C ${cx + 22} ${cy - 68}, ${cx + 4} ${cy - 26}, ${cx - 4} ${cy + 22} Z"
            fill="${p.secondary}" fill-opacity="0.12" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 1.2}" stroke-width="1.1" />
      <path d="M ${cx - 38} ${cy + 106} A 42 42 0 0 0 ${cx + 38} ${cy + 106}"
            fill="none" stroke="${p.accent}" stroke-opacity="0.45" stroke-width="1.6" />
    `,
    courtyard: `
      <rect x="${cx - 180}" y="${cy - 145}" width="360" height="290" fill="none" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 1.2}" stroke-width="1.2" />
      <line x1="${cx - 180}" y1="${cy}" x2="${cx + 180}" y2="${cy}" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 0.7}" stroke-width="1" />
      <line x1="${cx}" y1="${cy - 145}" x2="${cx}" y2="${cy + 145}" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 0.7}" stroke-width="1" />
      <circle cx="${cx}" cy="${cy}" r="54" fill="${p.accent}" fill-opacity="0.1" stroke="${p.line}" stroke-opacity="${p.lineOpacity * 1.3}" stroke-width="1.1" />
    `,
  };

  const escapeXml = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  return Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${p.bgStart}" />
          <stop offset="100%" stop-color="${p.bgEnd}" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)" />
      <rect x="28" y="28" width="${width - 56}" height="${height - 56}" fill="none" stroke="${p.line}" stroke-opacity="${p.lineOpacity}" stroke-width="1" />
      ${motifs[motif] ?? motifs.arch}
      <text x="${cx}" y="${height - 122}" text-anchor="middle" fill="${p.muted}" font-family="system-ui, -apple-system, sans-serif" font-size="14" letter-spacing="4.5">${escapeXml(kicker.toUpperCase())}</text>
      <text x="${cx}" y="${height - 84}" text-anchor="middle" fill="${p.text}" font-family="Georgia, serif" font-size="30" letter-spacing="1">${escapeXml(title)}</text>
      <text x="${cx}" y="${height - 54}" text-anchor="middle" fill="${p.muted}" font-family="system-ui, -apple-system, sans-serif" font-size="13" letter-spacing="1.2" opacity="0.85">${escapeXml(subtitle)}</text>
    </svg>
  `);
}

async function generatePlaceholders() {
  const placeholders = [
    {
      file: 'hero.webp',
      width: 1600,
      height: 1000,
      theme: 'plum',
      motif: 'botanical',
      kicker: 'Weligama · Down South · Sri Lanka',
      title: 'Livi & Villi Hotel',
      subtitle: 'Family-Run Coastal Sanctuary',
    },
    {
      file: 'story.webp',
      width: 1000,
      height: 1200,
      theme: 'ivory',
      motif: 'arch',
      kicker: 'Family-Run Boutique Stay',
      title: 'Three Quiet Rooms',
      subtitle: 'Property Photography Coming Soon',
    },
    {
      file: 'room-1.webp',
      width: 1200,
      height: 900,
      theme: 'ivory',
      motif: 'arch',
      kicker: 'Room 01 · Weligama',
      title: 'Guest Room One',
      subtitle: 'Photography Coming Soon',
    },
    {
      file: 'room-2.webp',
      width: 1200,
      height: 900,
      theme: 'coastal',
      motif: 'horizon',
      kicker: 'Room 02 · Weligama',
      title: 'Guest Room Two',
      subtitle: 'Photography Coming Soon',
    },
    {
      file: 'room-3.webp',
      width: 1200,
      height: 900,
      theme: 'plum',
      motif: 'botanical',
      kicker: 'Room 03 · Weligama',
      title: 'Guest Room Three',
      subtitle: 'Photography Coming Soon',
    },
    {
      file: 'weligama-coast.webp',
      width: 1200,
      height: 900,
      theme: 'coastal',
      motif: 'horizon',
      kicker: 'Southern Coast · Sri Lanka',
      title: 'Weligama Bay & Beyond',
      subtitle: 'Coastal Photography Coming Soon',
    },
    {
      file: 'sanctuary-detail.webp',
      width: 1200,
      height: 900,
      theme: 'ivory',
      motif: 'courtyard',
      kicker: 'Atmosphere & Details',
      title: 'Calm Coastal Living',
      subtitle: 'Property Photography Coming Soon',
    },
    {
      file: 'gallery-coast.webp',
      width: 1200,
      height: 900,
      theme: 'plum',
      motif: 'horizon',
      kicker: 'Down South Sri Lanka',
      title: 'Along New Galle Road',
      subtitle: 'Coastal Photography Coming Soon',
    },
  ];

  for (const item of placeholders) {
    const outPath = path.join(HOTEL_DIR, item.file);
    const svg = buildEditorialPlaceholderSvg(item);
    await sharp(svg).webp({ quality: 90 }).toFile(outPath);
  }
  console.log(`Generated ${placeholders.length} editorial placeholders in public/images/hotel/`);
}

await ensureDirs();
await optimizeBrandAssets();
await generatePlaceholders();
