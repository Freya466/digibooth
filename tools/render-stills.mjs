// Renders a theme's landing stills from its 3D scene:
//   landing/landscape-full.webp, portrait-full.webp   (fallback stills)
//   landing/portrait-bg.webp + portrait-booth.webp     (2.5D phone layers)
//   landing/landscape-bg.webp + landscape-booth.webp   (2.5D, phones sideways)
//   landing/hotspots.json                               (tag positions)
//
// Usage (from the repo root, with a local server on port 8000):
//   python3 -m http.server 8000 &
//   node tools/render-stills.mjs editorial
// Needs Playwright (npm i -D playwright, or a global install).

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const themeId = process.argv[2] ?? 'editorial';
const base = process.env.BASE_URL ?? 'http://localhost:8000';
const out = `themes/${themeId}/landing`;
const SIZES = {
  landscape: { width: 2880, height: 1620 }, // sharp on 1440-wide retina screens
  portrait: { width: 1290, height: 2300 },  // phone screen below the header, at 3x
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => m.type() === 'error' && console.error('page:', m.text()));
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(`${base}/tools/render-stills.html`);
await page.waitForFunction(() => window.ready === true);
mkdirSync(out, { recursive: true });

const positions = {};
for (const [orient, size] of Object.entries(SIZES)) {
  for (const layer of ['full', 'bg', 'booth']) {
    const t0 = Date.now();
    const { url, hotspots } = await page.evaluate((args) => window.renderStill(args), { themeId, layer, ...size });
    writeFileSync(`${out}/${orient}-${layer}.webp`, Buffer.from(url.split(',')[1], 'base64'));
    positions[orient] = hotspots;
    console.log(`${orient}-${layer}.webp ${size.width}x${size.height} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
}
writeFileSync(`${out}/hotspots.json`, JSON.stringify(positions, null, 2) + '\n');
await browser.close();
