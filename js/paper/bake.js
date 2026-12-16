// Prebaked prints for paper scenes (the landing's pop-up rooms).
//
// What is baked, and why: every printed card face (and its kraft back) is a deterministic canvas painting. Painting
// them is the slow part of opening the page (about 2.5 s on a laptop, several times that on a phone), so they are
// painted once ahead of time, at a higher resolution than the live default (sharper cards), and saved as WebP images.
// The page then only decodes images.
// What stays live: geometry, hinges and the pop-up motion, light, soft shadows, the lens (they depend on the camera,
// which the visitor turns), and the HTML tags (real text stays sharp and accessible at any zoom).
//
// Modes: ?bake records every print for tools/bake-paper.mjs; ?live paints everything live; otherwise the stage loads
// <theme>/<landing.baked>/manifest.json and paints live any print that is missing or no longer matches.
import { setPrintBake, printBake } from 'papercraft/lib/paperkit-2d.js';

function loadImage(dir, file) {
  return fetch(new URL(file, dir)).then((r) => { if (!r.ok) throw new Error(file); return r.blob(); })
    .then((b) => createImageBitmap(b));
}

/** dir: the baked folder's URL (absolute or relative to the page). Returns 'record' | 'baked' | 'live'. */
export async function startBake(dir) {
  const Q = new URLSearchParams(location.search);
  setPrintBake(null);
  if (Q.has('bake')) { setPrintBake({ mode: 'record' }); return 'record'; }
  if (Q.has('live') || !dir) return 'live';
  try {
    const base = new URL(dir, document.baseURI);
    const man = await (await fetch(new URL('manifest.json', base), { cache: 'no-cache' })).json();
    const [images, glows] = await Promise.all([
      Promise.all(man.items.map((it) => loadImage(base, it.file))),
      Promise.all(man.items.map((it) => (it.glow ? loadImage(base, it.glow) : null))),
    ]);
    setPrintBake({ mode: 'load', items: man.items, images, glows });
    return 'baked';
  } catch (err) {
    console.warn('paper: no baked prints, painting live', err);
    return 'live';
  }
}

/** After a ?bake build: every recorded print as WebP data URLs plus the manifest entries (used by tools/bake-paper.mjs). */
export function exportBake() {
  const b = printBake();
  if (!b || b.mode !== 'record') return null;
  const pad = (i) => String(i).padStart(3, '0');
  const items = [], files = [];
  b.records.forEach((r, i) => {
    const file = `p${pad(i)}.webp`;
    files.push({ file, data: r.canvas.toDataURL('image/webp', 0.9) });
    const it = { file, n: r.n, bw: +r.bw.toFixed(4), bh: +r.bh.toFixed(4), w: r.canvas.width, h: r.canvas.height };
    if (r.glow) { it.glow = `g${pad(i)}.webp`; files.push({ file: it.glow, data: r.glow.toDataURL('image/webp', 0.9) }); }
    items.push(it);
  });
  return { manifest: { version: 1, count: items.length, items }, files };
}

/** How the load went: prints drawn from images vs painted live (a miss means the scene changed: re-bake). */
export function endBake() { setPrintBake(null); }

export function bakeReport() {
  const b = printBake();
  return b ? { mode: b.mode, prints: b.next, misses: b.misses || 0 } : { mode: 'live' };
}
