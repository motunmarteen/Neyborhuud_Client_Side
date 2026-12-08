/**
 * Generate every app icon from the official NeyborHuud logo (owner 2026-12-08: green pin,
 * blue circle, green house with a bold blue H; no word under it).
 * Sources (vector, edit these): public/brand/neyborhuud-mark.svg (pin alone, see-through),
 * neyborhuud-icon.svg (white square, pin large: iPhone, browser, install),
 * neyborhuud-icon-maskable.svg (pin inside Android's safe circle).
 * The text word logo (NeyborHuudLogo) is separate and not touched here.
 * Run: node scripts/generate-app-icons.mjs
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => path.join(root, 'public/brand', f);
const out = async (rel, buf) => {
  await mkdir(path.dirname(path.join(root, rel)), { recursive: true });
  await sharp(buf).png().toFile(path.join(root, rel));
  console.log('wrote', rel);
};
const svg = (f, size) => sharp(src(f), { density: Math.max(72, Math.ceil((size / 1024) * 72 * 4)) }).resize(size, size);

// The pin alone, trimmed tight (landing page, desktop card, favicons).
// (sharp trims before it resizes, so render first, then trim in a second step.)
const markFull = await sharp(src('neyborhuud-mark.svg'), { density: 144 }).png().toBuffer();
const markTrim = await sharp(markFull).trim().png().toBuffer();
await out('public/brand/neyborhuud-mark-light.png', await sharp(markTrim).resize({ height: 804 }).toBuffer());

const centred = async (size, ratio, bg) => {
  const inner = await sharp(markTrim).resize({ height: Math.round(size * ratio) }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: inner, gravity: 'centre' }])
    .png()
    .toBuffer();
};
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
// Emails (server src/services/emailLayout.ts): pin at 2x for a 48 px-tall header logo.
await out('public/brand/email-mark.png', await sharp(markTrim).resize({ height: 96 }).png().toBuffer());
await out('public/favicon-16.png', await centred(16, 1, clear));
await out('public/favicon-32.png', await centred(32, 1, clear));

// favicon.ico (16, 32, 48): Google results, bookmarks and some browsers ask for /favicon.ico.
const icoParts = await Promise.all([16, 32, 48].map((n) => centred(n, 1, clear)));
const icoHead = Buffer.alloc(6 + 16 * icoParts.length);
icoHead.writeUInt16LE(0, 0); icoHead.writeUInt16LE(1, 2); icoHead.writeUInt16LE(icoParts.length, 4);
let icoOffset = icoHead.length;
icoParts.forEach((png, i) => {
  const n = [16, 32, 48][i], e = 6 + 16 * i;
  icoHead.writeUInt8(n, e); icoHead.writeUInt8(n, e + 1); icoHead.writeUInt16LE(1, e + 4); icoHead.writeUInt16LE(32, e + 6);
  icoHead.writeUInt32LE(png.length, e + 8); icoHead.writeUInt32LE(icoOffset, e + 12); icoOffset += png.length;
});
await writeFile(path.join(root, 'public/favicon.ico'), Buffer.concat([icoHead, ...icoParts]));
console.log('wrote public/favicon.ico');

for (const [rel, size] of [['public/icon.png', 512], ['public/icon-192.png', 192], ['public/icon-512.png', 512], ['public/apple-touch-icon.png', 180]]) {
  await out(rel, await svg('neyborhuud-icon.svg', size).flatten({ background: '#ffffff' }).toBuffer());
}
for (const [rel, size] of [['public/icon-maskable-192.png', 192], ['public/icon-maskable-512.png', 512]]) {
  await out(rel, await svg('neyborhuud-icon-maskable.svg', size).flatten({ background: '#ffffff' }).toBuffer());
}

// Android notification badge: Android paints it as a white shape, so a plain pin outline.
const silhouette = await sharp(await centred(96, 0.94, clear)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < silhouette.data.length; i += 4) { silhouette.data[i] = silhouette.data[i + 1] = silhouette.data[i + 2] = 255; }
await out('public/badge-96.png', await sharp(silhouette.data, { raw: silhouette.info }).png().toBuffer());

// Sources for the future store apps (Capacitor): icon, adaptive layers, splash.
await out('assets/icon.png', await svg('neyborhuud-icon.svg', 1024).flatten({ background: '#ffffff' }).toBuffer());
await out('assets/icon-foreground.png', await centred(1024, 0.6, clear));
await out('assets/icon-background.png', await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#ffffff' } }).png().toBuffer());
for (const f of ['assets/splash.png', 'assets/splash-dark.png']) await out(f, await centred(2732, 0.2, { r: 6, g: 9, b: 8, alpha: 1 }));

console.log('App icons generated from public/brand/neyborhuud-*.svg');
