// Prebake a theme's paper landing:
//   1. every card print, painted once at a higher resolution, into themes/<id>/<landing.baked> (WebP + manifest.json);
//      the live stage then only decodes images instead of painting (much faster on slow devices, and sharper);
//   2. the phone and fallback images of the same scene into themes/<id>/<landing.stills>: <orientation>-full / -bg /
//      -booth.webp (the booth cut out for the 2.5D depth effect), -full-open / -booth-open (the same with the curtain
//      drawn, shown as the visitor enters), thumb.webp (640 px, for the theme picker) and hotspots.json (tags, the caption under the booth, the doorway box).
// Run from the repo root with a local server (needs Playwright; NODE_PATH=$(npm root -g) if it is installed globally):
//   python3 -m http.server 8000 &
//   node tools/bake-paper.mjs editorial
// Re-run after any change to the theme's paper.js, its hotspot anchors or the paper engine.
import { createRequire } from 'module';
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8000';
const RES = process.env.RES || '1.3';   // print resolution: 1 = the kit's live default; higher is sharper and heavier
const id = process.argv[2] || 'editorial';
const theme = JSON.parse(readFileSync(join('themes', id, 'theme.json'), 'utf8'));
if (!theme.landing?.paper || !theme.landing?.baked) throw new Error(`${id}: theme.json has no landing.paper / landing.baked`);
const BAKED = join('themes', id, theme.landing.baked), STILLS = join('themes', id, theme.landing.stills || 'landing/');

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const open = async (query, w, h, scale = 1) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'warning' && m.text().startsWith('paper:')) errors.push(m.text()); });
  await page.goto(`${BASE}/tools/paper-stills.html?theme=${id}&w=${w}&h=${h}&capture&${query}`);
  await page.waitForFunction(() => window.__stillsReady, null, { timeout: 240000 });
  return page;
};
const save = (dir, file, dataUrl) => writeFileSync(join(dir, file), Buffer.from(dataUrl.split(',')[1], 'base64'));

// 1. prints (roam: every row printed sharp, not only the lens's band)
const rec = await open(`bake&roam&res=${RES}`, 1920, 1080);
const out = await rec.evaluate(() => window.__paperBake.export());
await rec.close();
rmSync(BAKED, { recursive: true, force: true });
mkdirSync(BAKED, { recursive: true });
let bytes = 0, px = 0;
for (const f of out.files) { save(BAKED, f.file, f.data); bytes += Buffer.from(f.data.split(',')[1], 'base64').length; }
for (const it of out.manifest.items) px += it.w * it.h;
writeFileSync(join(BAKED, 'manifest.json'), JSON.stringify(out.manifest));
console.log(`prints: ${out.manifest.count} -> ${BAKED} (${(bytes / 1048576).toFixed(2)} MB, ${(px / 1e6).toFixed(1)} Mpx)`);

// 2. phone and fallback images (2x pixel density), drawn with the baked prints
mkdirSync(STILLS, { recursive: true });
const spots = {};
for (const [name, w, h] of [['landscape', 1440, 810], ['portrait', 645, 1150]]) {
  const page = await open('', w, h, 2);
  const report = await page.evaluate(() => window.__paperBake.report());
  const s = await page.evaluate(() => window.__stills.shoot());
  for (const layer of ['full', 'bg', 'booth', 'full-open', 'booth-open']) save(STILLS, `${name}-${layer}.webp`, s[layer]);
  if (name === 'landscape') save(STILLS, 'thumb.webp', s.thumb);   // the theme picker's picture
  spots[name] = s.spots;
  await page.close();
  console.log(`stills ${name}: ${s.size.join('x')}, prints ${report.mode} (${report.misses} painted live)`);
}
writeFileSync(join(STILLS, 'hotspots.json'), JSON.stringify(spots, null, 2) + '\n');
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
