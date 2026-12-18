// Builds the app icons from the original logo image (assets/icon-source.jpg):
// crops the dark rounded square, paints its outer corners solid #0A0A0C (iOS rounds them itself),
// normalizes the JPEG's near-black background to #0A0A0C and exports the PNG sizes.
// Usage: npm run icons   (requires `playwright` resolvable from this machine)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const source = `data:image/jpeg;base64,${readFileSync('assets/icon-source.jpg').toString('base64')}`;
const targets = [
  { file: 'public/icons/apple-touch-icon.png', size: 180, inset: 1 },
  { file: 'public/icons/icon-192.png', size: 192, inset: 1 },
  { file: 'public/icons/icon-512.png', size: 512, inset: 1 },
  { file: 'public/icons/icon-maskable-512.png', size: 512, inset: 0.8 },
  { file: 'public/icons/favicon-64.png', size: 64, inset: 1 },
];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');

const outputs = await page.evaluate(
  async ({ source, targets }) => {
    const img = new Image();
    img.src = source;
    await img.decode();
    const work = document.createElement('canvas');
    work.width = img.width;
    work.height = img.height;
    const wctx = work.getContext('2d');
    wctx.drawImage(img, 0, 0);
    const all = wctx.getImageData(0, 0, img.width, img.height).data;

    // 1. Bounding box of the dark square (rows/columns where most pixels are dark).
    const dark = (x, y) => {
      const i = (y * img.width + x) * 4;
      return Math.max(all[i], all[i + 1], all[i + 2]) < 60;
    };
    const rowDark = (y) => { let n = 0; for (let x = 0; x < img.width; x++) n += dark(x, y); return n; };
    const colDark = (x) => { let n = 0; for (let y = 0; y < img.height; y++) n += dark(x, y); return n; };
    let top = 0, bottom = img.height - 1, left = 0, right = img.width - 1;
    while (rowDark(top) < img.width * 0.3) top++;
    while (rowDark(bottom) < img.width * 0.3) bottom--;
    while (colDark(left) < img.height * 0.3) left++;
    while (colDark(right) < img.height * 0.3) right--;
    const side = Math.min(right - left, bottom - top) + 1;
    const cx = (left + right) / 2, cy = (top + bottom) / 2;
    const sx = Math.round(cx - side / 2), sy = Math.round(cy - side / 2);

    // 2. Square crop at native resolution.
    const crop = document.createElement('canvas');
    crop.width = crop.height = side;
    const cctx = crop.getContext('2d');
    cctx.drawImage(img, sx, sy, side, side, 0, 0, side, side);
    const data = cctx.getImageData(0, 0, side, side);
    const px = data.data;

    // 3. Corners: everything outside a slightly inset rounded rect becomes #0A0A0C
    //    (the inset swallows the anti-aliased light fringe of the original rounded corners).
    const radius = side * 0.24;
    const inset = 3;
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const i = (y * side + x) * 4;
        const qx = x < radius ? radius - x : x > side - 1 - radius ? x - (side - 1 - radius) : 0;
        const qy = y < radius ? radius - y : y > side - 1 - radius ? y - (side - 1 - radius) : 0;
        const outsideCorner = qx > 0 && qy > 0 && Math.hypot(qx, qy) > radius - inset;
        const edge = x < inset || y < inset || x >= side - inset || y >= side - inset;
        // 4. Normalize near-black, unsaturated JPEG background to exactly #0A0A0C.
        const max = Math.max(px[i], px[i + 1], px[i + 2]);
        const min = Math.min(px[i], px[i + 1], px[i + 2]);
        const nearBlack = max < 34 && max - min < 12;
        if (outsideCorner || edge || nearBlack) {
          px[i] = 10; px[i + 1] = 10; px[i + 2] = 12; px[i + 3] = 255;
        }
      }
    }
    cctx.putImageData(data, 0, 0);

    // 5. Export each size (maskable keeps the logo inside the safe zone).
    return targets.map(({ size, inset: k }) => {
      const out = document.createElement('canvas');
      out.width = out.height = size;
      const octx = out.getContext('2d');
      octx.fillStyle = '#0A0A0C';
      octx.fillRect(0, 0, size, size);
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      const s = size * k;
      octx.drawImage(crop, (size - s) / 2, (size - s) / 2, s, s);
      return { crop: [sx, sy, side], url: out.toDataURL('image/png') };
    });
  },
  { source, targets },
);

outputs.forEach(({ url, crop }, i) => {
  writeFileSync(targets[i].file, Buffer.from(url.split(',')[1], 'base64'));
  console.log('✓', targets[i].file, i === 0 ? `(crop x=${crop[0]} y=${crop[1]} side=${crop[2]}px)` : '');
});
await browser.close();
