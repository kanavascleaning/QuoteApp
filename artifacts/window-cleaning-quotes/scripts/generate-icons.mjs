#!/usr/bin/env node
/**
 * Regenerates every app icon from ONE source file: src/assets/logo.svg.
 *
 *   pnpm run icons        (from artifacts/window-cleaning-quotes)
 *
 * Source file convention
 *   - viewBox "0 0 N N" (square).
 *   - The FIRST element is a full-size <rect> that is the coloured background
 *     (its fill colour becomes the brand colour for maskable / adaptive icons).
 *   - Everything after it is "the drawing" (here: the window and its shine).
 *
 * Generated files
 *   public/logo.svg, public/favicon.svg, public/favicon-32.png
 *   public/icons/icon-{192,512}.png            logo exactly as drawn
 *   public/icons/icon-maskable-{192,512}.png   full-bleed, drawing inside the central 80%
 *   public/icons/apple-touch-icon.png (180)    full-bleed, drawing ~70% of the width
 *   android/.../mipmap-*  ic_launcher.png, ic_launcher_round.png,
 *                         ic_launcher_foreground.png (adaptive, drawing only,
 *                         inside the 66dp safe zone of the 108dp canvas)
 *   android/.../values/ic_launcher_background.xml   adaptive background colour
 *   android/.../values/splash_colors.xml            splash background colour
 *   android/.../drawable-nodpi/splash_logo.png      logo shown on the splash
 *   android/.../drawable*\/splash.png               legacy splash images (dark + logo)
 *
 * The Android XML wiring (adaptive icon files, splash theme) is static and
 * lives in the repo; this script only produces the images and colours it uses.
 */
import { copyFile, readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(root, ...p);
const RES = at('android/app/src/main/res');

// Splash screen background (the app's ink colour, see docs/DESIGN.md).
const SPLASH_BACKGROUND = '#0F1B26';

// ---------- read and split the source logo ----------
const source = await readFile(at('src/assets/logo.svg'), 'utf8');
const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(source);
if (!vb || vb[1] !== vb[2]) throw new Error('logo.svg needs a square viewBox like "0 0 64 64".');
const N = Number(vb[1]);

const bgRect = new RegExp(
  `<rect\\b(?=[^>]*\\bwidth="${N}")(?=[^>]*\\bheight="${N}")[^>]*/>`,
).exec(source);
if (!bgRect) throw new Error(`logo.svg: the first element must be a full-size ${N}x${N} background <rect>.`);
const brand = /fill="([^"]+)"/.exec(bgRect[0])?.[1];
if (!brand) throw new Error('logo.svg: the background <rect> needs a fill colour.');
const drawing = source
  .slice(source.indexOf(bgRect[0]) + bgRect[0].length)
  .replace(/<\/svg>\s*$/, '')
  .trim();

// ---------- measure the drawing (bounding box, in logo units) ----------
async function measureDrawing() {
  const px = 2048;
  const png = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${px}" height="${px}">${drawing}</svg>`),
  )
    .png()
    .toBuffer();
  const { info } = await sharp(png).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const u = N / px;
  const left = -info.trimOffsetLeft * u;
  const top = -info.trimOffsetTop * u;
  const width = info.width * u;
  const height = info.height * u;
  return { cx: left + width / 2, cy: top + height / 2, width, height, halfDiagonal: Math.hypot(width, height) / 2 };
}
const box = await measureDrawing();

// ---------- rendering helpers ----------
const render = (svg, size) => sharp(Buffer.from(svg), { density: 72 * Math.max(1, (size / N) * 2) }).resize(size, size);

/** The logo exactly as drawn, at size x size. */
const logoAsDrawn = (size) =>
  render(source.replace('<svg ', `<svg width="${size}" height="${size}" `), size);

/**
 * The drawing alone (optionally on a background) at size x size, centred, and
 * scaled so that it fits inside a circle of `circle` x size, or so that its
 * width is `width` x size.
 */
function composed(size, { background = 'none', circle, width }) {
  const k =
    width !== undefined
      ? (width * size) / box.width
      : ((circle * size) / 2 / box.halfDiagonal) * 0.96; // 4% breathing room
  const bg =
    background === 'square'
      ? `<rect width="${size}" height="${size}" fill="${brand}"/>`
      : background === 'circle'
        ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${brand}"/>`
        : '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">` +
    `${bg}<g transform="translate(${size / 2} ${size / 2}) scale(${k}) translate(${-box.cx} ${-box.cy})">${drawing}</g></svg>`;
  return render(svg, size);
}

const save = async (img, file) => {
  await mkdir(path.dirname(file), { recursive: true });
  await img.png({ compressionLevel: 9 }).toFile(file);
  console.log('wrote', path.relative(root, file));
};
const text = async (file, body) => {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  console.log('wrote', path.relative(root, file));
};

// ---------- web: logo, favicon, PWA icons ----------
await copyFile(at('src/assets/logo.svg'), at('public/logo.svg'));
await copyFile(at('src/assets/logo.svg'), at('public/favicon.svg'));
console.log('wrote public/logo.svg, public/favicon.svg');
await save(logoAsDrawn(32), at('public/favicon-32.png'));

for (const s of [192, 512]) {
  await save(logoAsDrawn(s), at(`public/icons/icon-${s}.png`));
  await save(composed(s, { background: 'square', circle: 0.8 }), at(`public/icons/icon-maskable-${s}.png`));
}
await save(composed(180, { background: 'square', width: 0.7 }).flatten({ background: brand }), at('public/icons/apple-touch-icon.png'));

// ---------- Android launcher icons ----------
const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [name, d] of Object.entries(densities)) {
  const dir = path.join(RES, `mipmap-${name}`);
  await save(logoAsDrawn(48 * d), path.join(dir, 'ic_launcher.png'));
  await save(composed(48 * d, { background: 'circle', circle: 0.84 }), path.join(dir, 'ic_launcher_round.png'));
  // Adaptive foreground: drawing only, inside the 66dp safe zone of the 108dp canvas.
  await save(composed(108 * d, { circle: 66 / 108 }), path.join(dir, 'ic_launcher_foreground.png'));
}
await text(
  path.join(RES, 'values/ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${brand}</color>\n</resources>\n`,
);

// ---------- Android splash ----------
await text(
  path.join(RES, 'values/splash_colors.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_background">${SPLASH_BACKGROUND}</color>\n</resources>\n`,
);
await save(logoAsDrawn(512), path.join(RES, 'drawable-nodpi/splash_logo.png'));

// Legacy splash images: keep their existing sizes, make them dark with the logo centred.
for (const dir of (await readdir(RES)).filter((n) => n === 'drawable' || /^drawable-(port|land)-/.test(n))) {
  const file = path.join(RES, dir, 'splash.png');
  let meta;
  try {
    meta = await sharp(file).metadata();
  } catch {
    continue;
  }
  const logoSize = Math.round(Math.min(meta.width, meta.height) * 0.3);
  const logo = await logoAsDrawn(logoSize).png().toBuffer();
  await save(
    sharp({ create: { width: meta.width, height: meta.height, channels: 3, background: SPLASH_BACKGROUND } }).composite([
      { input: logo, gravity: 'centre' },
    ]),
    file,
  );
}
