// Bake the paper landing's prints and posters into labs/paper/baked/.
// Run from the repo root with a local server on BASE_URL (default http://localhost:8000):
//   python3 -m http.server 8000 &
//   node tools/bake-paper.mjs            (needs Playwright; NODE_PATH=$(npm root -g) if it is installed globally)
// Re-run after any change to labs/paper/scene.js: a print whose outline changed is painted live until then.
import { createRequire } from 'module';
import { mkdirSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8000';
const OUT = join(process.cwd(), 'labs/paper/baked');
const RES = process.env.RES || '1.3';   // print resolution: 1 = the kit's live default; higher is sharper and heavier

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const open = async (query, viewport, scale = 1) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${BASE}/labs/paper/?capture&${query}`);
  await page.waitForFunction(() => window.__paperBake && window.__papercraft, null, { timeout: 180000 });
  return page;
};

// 1. record every print at full quality (roam: every row printed sharp, not only the lens's band)
const rec = await open(`bake&roam&res=${RES}`, { width: 1920, height: 1080 });
const out = await rec.evaluate(() => window.__paperBake.export());
await rec.close();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let bytes = 0, px = 0;
for (const f of out.files) {
  const buf = Buffer.from(f.data.split(',')[1], 'base64');
  bytes += buf.length; writeFileSync(join(OUT, f.file), buf);
}
for (const it of out.manifest.items) px += it.w * it.h;
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(out.manifest));
console.log(`prints: ${out.manifest.count} (${out.files.length} files), ${(bytes / 1048576).toFixed(2)} MB, ${(px / 1e6).toFixed(1)} Mpx`);

// 2. posters: the flat page (t = 0) shown blurred while the page loads, landscape and portrait
for (const [name, vp, scale] of [['landscape', { width: 1600, height: 900 }, 1], ['portrait', { width: 390, height: 844 }, 2]]) {
  const page = await open('', vp, scale);
  const report = await page.evaluate(() => window.__paperBake.report());
  await page.evaluate(() => { window.__papercraft.restart(); window.__papercraft.step(0.02); });
  await page.addStyleTag({ content: '.mast,.note,.tag,.loading,.poster{display:none!important}' });
  await page.waitForTimeout(500);
  const png = (await page.screenshot()).toString('base64');
  const webp = await page.evaluate(async (b64) => {   // WebP through the browser's own encoder
    const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    c.getContext('2d').drawImage(bmp, 0, 0);
    return c.toDataURL('image/webp', 0.8).split(',')[1];
  }, png);
  writeFileSync(join(OUT, `poster-${name}.webp`), Buffer.from(webp, 'base64'));
  await page.close();
  console.log(`poster ${name}: prints ${report.mode}, ${report.prints} drawn, ${report.misses} painted live`);
}
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
