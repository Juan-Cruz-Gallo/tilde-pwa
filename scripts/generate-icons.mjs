// Renders the app icons (SVG favicon + PNGs) from one vector design, using Playwright Chromium.
// Usage: npm run icons   (requires `playwright` resolvable from this machine)
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BG = '#0A0A0C';

/** Loop that flows into a check stroke: electric blue on the left fading to white on the right. */
function glyph() {
  return `
    <defs>
      <linearGradient id="g" x1="110" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#00B4D8"/>
        <stop offset="0.45" stop-color="#38BDF8"/>
        <stop offset="1" stop-color="#FFFFFF"/>
      </linearGradient>
      <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="14"/>
      </filter>
    </defs>
    <path id="loop" d="M 292 318 C 252 396, 120 398, 120 306 C 120 222, 238 214, 278 296 C 304 350, 330 362, 392 168"
      fill="none" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/>
    <use href="#loop" stroke="#38BDF8" opacity="0.45" filter="url(#glow)"/>
    <use href="#loop" stroke="url(#g)"/>`;
}

/** Full-bleed square (iOS rounds the corners). `inset` shrinks the glyph for maskable icons. */
function iconSvg(size, inset = 1) {
  const k = (size * inset) / 512;
  const o = (size - size * inset) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${BG}"/>
    <g transform="translate(${o} ${o}) scale(${k})">${glyph()}</g>
  </svg>`;
}

// Favicon: same design with rounded corners, since browsers do not mask it.
writeFileSync(
  'public/icons/icon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${BG}"/>${glyph()}</svg>\n`,
);
console.log('✓ public/icons/icon.svg');

const targets = [
  { file: 'public/icons/apple-touch-icon.png', size: 180, inset: 1 },
  { file: 'public/icons/icon-192.png', size: 192, inset: 1 },
  { file: 'public/icons/icon-512.png', size: 512, inset: 1 },
  { file: 'public/icons/icon-maskable-512.png', size: 512, inset: 0.8 },
];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const { file, size, inset } of targets) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0">${iconSvg(size, inset)}</body></html>`);
  writeFileSync(file, await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } }));
  console.log('✓', file);
}
await browser.close();
