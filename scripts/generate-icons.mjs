// Renders the PNG app icons from an inline SVG using the locally available Playwright Chromium.
// Usage: npm run icons   (requires `playwright` resolvable from this machine)
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ACCENT = '#52D017';

/** Full-bleed square (iOS and Android round the corners themselves). `inset` shrinks the glyph for maskable icons. */
function iconSvg(size, inset = 1) {
  const s = size * inset;
  const o = (size - s) / 2;
  const k = s / 512;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${ACCENT}"/>
    <g transform="translate(${o} ${o}) scale(${k})">
      <rect x="96" y="96" width="320" height="320" rx="88" fill="#ffffff" opacity="0.18"/>
      <path d="M158 262 l68 68 l130 -150" fill="none" stroke="#ffffff" stroke-width="52" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;
}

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
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } });
  writeFileSync(file, png);
  console.log('✓', file);
}
await browser.close();
