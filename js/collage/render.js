// Collage pages: the kit of pieces a theme offers, and the renderer that draws a page (on screen and for export).
//
// A theme lists its collage module in theme.json ("collage": "collage.js"). It exports (all optional):
//   backgrounds [{ id, name, draw(g, W, H) | image: 'collage/x.webp' (covers the page; with tile: repeated,
//                 tile = its width in page fractions) }]
//   holders     [{ id, name, aspect, accepts: 'photo' | 'strip', window: { x, y, w, h, r? }, under?(g), over?(g) }]
//                 drawn in a box 100 units tall and 100 × aspect wide; the photo fills `window` (cover fit),
//                 painted between under() (the body) and over() (glare, a pocket's front, a clip).
//                 Or image: 'collage/x.webp', a picture with a transparent screen: the photo is painted in
//                 `window` and the picture on top of it.
//   stickers    [{ id, name, aspect?, draw(g) | image }]  extra stickers; the theme's decor stickers are always included
//   templates   [{ id, name, background, items: [...] }]  items as on a page (below); a starting point only
//   fonts       fonts to load before drawing
//
// A page: { id, theme, size: '9:16' | '4:5', background: id, items: [{ key, kind: 'holder' | 'sticker', id,
//   x, y (centre, fractions of the page), w (fraction of the page width), rot (radians), fill?: { stripId, photo } }] }
//   fill.photo is the photo's index in the strip (0–3), or null for the whole strip.
// Item order is the stacking order (last on top).

import { loadDecor, drawSticker } from '../decor.js';
import { LAYOUTS } from '../strip.js';

export const SIZES = {
  '9:16': { id: '9:16', name: 'Story 9:16', width: 1080, height: 1920 },
  '4:5': { id: '4:5', name: 'Post 4:5', width: 1080, height: 1350 },
};

// Pieces every theme gets.
const CORE = {
  backgrounds: [{ id: 'plain', name: 'Plain', draw(g, W, H, theme) { g.fillStyle = theme.colors?.surface ?? '#f4f2ee'; g.fillRect(0, 0, W, H); } }],
  holders: [
    {
      id: 'print', name: 'Print', aspect: 0.82, accepts: 'photo', window: { x: 6, y: 6, w: 70, h: 70 },
      under(g) { g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(0,0,0,0.22)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.fillRect(0, 0, 82, 100); g.shadowColor = 'transparent'; },
    },
    {
      id: 'strip-print', name: 'Strip', aspect: 0.36, accepts: 'strip', window: { x: 0, y: 0, w: 36, h: 100 },
      under(g) { g.shadowColor = 'rgba(0,0,0,0.22)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.fillStyle = '#fff'; g.fillRect(0, 0, 36, 100); g.shadowColor = 'transparent'; },
    },
  ],
};

const kits = new Map();

/** The theme's collage kit: core pieces plus the theme's, with images and fonts loaded. */
export function loadKit(theme) {
  if (!kits.has(theme.id)) {
    kits.set(theme.id, (async () => {
      let mod = {};
      if (theme.collage) {
        try { mod = await import(new URL(theme.base + theme.collage, document.baseURI).href); } catch (err) { console.warn('Collage kit did not load', err); }
      }
      const decor = await loadDecor(theme);
      const url = (p) => new URL(theme.base + p, document.baseURI).href;
      const backgrounds = [...CORE.backgrounds, ...(mod.backgrounds ?? [])];
      const pictures = [...backgrounds, ...(mod.holders ?? []), ...(mod.stickers ?? [])].filter((p) => p.image && !p.loaded);
      await Promise.all([
        ...(mod.fonts ?? []).map((f) => document.fonts.load(f).catch(() => {})),
        ...pictures.map((p) => new Promise((resolve) => {
          const img = new Image();
          img.onload = () => { p.loaded = img; p.aspect ??= img.width / img.height; resolve(); };
          img.onerror = () => { console.warn('Collage picture did not load', p.image); resolve(); };
          img.src = url(p.image);
        })),
      ]);
      return {
        theme,
        backgrounds,
        holders: [...(mod.holders ?? []), ...CORE.holders],
        stickers: [...decor.stickers, ...(mod.stickers ?? [])],
        templates: mod.templates ?? [],
      };
    })());
  }
  return kits.get(theme.id);
}

export const findPiece = (kit, item) => (item.kind === 'holder' ? kit.holders : kit.stickers).find((p) => p.id === item.id) ?? null;
export const aspectOf = (kit, item) => findPiece(kit, item)?.aspect ?? 1;

/** A page made from a template, laid out for a page size (templates are drawn for 9:16 and shrink to fit 4:5). */
export function fromTemplate(template, size, theme) {
  let k = 0;
  const fit = size === '4:5' ? SIZES['4:5'].height / SIZES['9:16'].height : 1;
  return {
    theme: theme.id,
    size,
    background: template?.background ?? 'plain',
    items: (template?.items ?? []).map((it) => ({
      key: `i${k++}`, kind: 'holder', rot: 0, fill: null, ...it,
      x: 0.5 + (it.x - 0.5) * fit, y: it.y, w: it.w * fit,
    })),
  };
}

/** The same page on another page size: positions keep their place, sizes shrink or grow with the height. */
export function resizePage(page, size) {
  if (page.size === size) return page;
  const from = SIZES[page.size] ?? SIZES['9:16'], to = SIZES[size];
  const k = (to.height / to.width) / (from.height / from.width);
  return {
    ...page, size,
    items: page.items.map((it) => ({ ...it, x: 0.5 + (it.x - 0.5) * k, w: it.w * k })),
  };
}

/** A page's item as a box in page pixels: centre, width, height, turn. */
export function boxOf(kit, item, W) {
  const aspect = aspectOf(kit, item);
  return { w: item.w * W, h: (item.w * W) / aspect };
}

// ---- photos: a strip, or one photo cut from it ---------------------------------------------------------------------

/** The source rectangle of a fill inside its strip image (whole strip, or one slot of the strip's layout). */
export function fillSource(bitmap, layoutId, photo) {
  const L = LAYOUTS[layoutId] ?? LAYOUTS.strip;
  if (photo == null) return { x: 0, y: 0, w: bitmap.width, h: bitmap.height };
  const k = bitmap.width / L.width, s = L.slots[photo] ?? L.slots[0];
  return { x: s.x * k, y: s.y * k, w: s.w * k, h: s.h * k };
}

function drawCover(g, img, src, x, y, w, h) {
  const ar = w / h, sr = src.w / src.h;
  let sw = src.w, sh = src.h, sx = src.x, sy = src.y;
  if (sr > ar) { sw = src.h * ar; sx += (src.w - sw) / 2; } else { sh = src.w / ar; sy += (src.h - sh) / 2; }
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// A whole strip is shown complete (a grid card in a tall holder sits in the middle, on white).
function drawContain(g, img, x, y, w, h) {
  const k = Math.min(w / img.width, h / img.height), dw = img.width * k, dh = img.height * k;
  if (dw < w - 0.5 || dh < h - 0.5) { g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); }
  g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

// ---- drawing a page ------------------------------------------------------------------------------------------------

/**
 * Draws `page` into g at W × H. media: Map stripId → { bitmap, layout }. editing: show empty holders as dashed
 * "add a photo" windows (the export shows them as a plain card).
 */
export function renderPage(g, page, W, H, kit, media, { editing = false } = {}) {
  g.save();
  g.clearRect(0, 0, W, H);
  const bg = kit.backgrounds.find((b) => b.id === page.background) ?? kit.backgrounds[0];
  drawBackground(g, bg, W, H, kit.theme);
  for (const item of page.items) {
    const piece = findPiece(kit, item);
    if (!piece) continue;
    const cx = item.x * W, cy = item.y * H, w = item.w * W;
    if (item.kind === 'sticker') {
      if (editing) drawCachedSticker(g, piece, cx, cy, w, item.rot ?? 0);
      else drawSticker(g, piece, { cx, cy, w, rot: item.rot });
      continue;
    }
    drawHolder(g, piece, item, { cx, cy, w }, media, editing);
  }
  g.restore();
}

// While editing, a sticker is painted once per size step and reused, so dragging stays smooth.
const stickerArt = new Map();
function drawCachedSticker(g, piece, cx, cy, w, rot) {
  const aspect = piece.aspect ?? 1, h = w / aspect;
  const px = Math.ceil((h * (g.getTransform().a || 1)) / 48) * 48;   // art height in pixels, in steps of 48
  const key = `${piece.id}@${px}`;
  let art = stickerArt.get(key);
  if (!art) {
    art = document.createElement('canvas');
    art.height = px; art.width = Math.max(1, Math.round(px * aspect));
    drawSticker(art.getContext('2d'), piece, { cx: art.width / 2, cy: px / 2, w: art.width });
    if (stickerArt.size > 160) stickerArt.clear();
    stickerArt.set(key, art);
  }
  g.save(); g.translate(cx, cy); g.rotate(rot); g.drawImage(art, -w / 2, -h / 2, w, h); g.restore();
}

export function drawBackground(g, bg, W, H, theme) {
  if (bg.loaded && bg.tile) {
    const tw = bg.tile * W, th = tw * (bg.loaded.height / bg.loaded.width);
    for (let y = 0; y < H; y += th) for (let x = 0; x < W; x += tw) g.drawImage(bg.loaded, x, y, tw, th);
  } else if (bg.loaded) {
    const img = bg.loaded;
    drawCover(g, img, { x: 0, y: 0, w: img.width, h: img.height }, 0, 0, W, H);
  } else if (bg.draw) bg.draw(g, W, H, theme);
}

export function drawHolder(g, piece, item, { cx, cy, w }, media, editing) {
  const aspect = piece.aspect ?? 1, s = w / (100 * aspect);
  g.save();
  g.translate(cx, cy);
  g.rotate(item.rot ?? 0);
  g.scale(s, s);
  g.translate(-50 * aspect, -50);
  piece.under?.(g);
  const win = piece.window ?? { x: 0, y: 0, w: 100 * aspect, h: 100 };
  const m = item.fill && media?.get(item.fill.stripId);
  g.save();
  g.beginPath(); win.r ? g.roundRect(win.x, win.y, win.w, win.h, win.r) : g.rect(win.x, win.y, win.w, win.h); g.clip();
  if (m && item.fill.photo == null) drawContain(g, m.bitmap, win.x, win.y, win.w, win.h);
  else if (m) drawCover(g, m.bitmap, fillSource(m.bitmap, m.layout, item.fill.photo), win.x, win.y, win.w, win.h);
  else {
    g.fillStyle = editing ? 'rgba(255,255,255,0.75)' : '#e9e6e1';
    g.fillRect(win.x, win.y, win.w, win.h);
    if (editing) {
      const u = Math.min(win.w, win.h);
      g.strokeStyle = 'rgba(60,60,70,0.45)'; g.lineWidth = Math.max(0.6, u * 0.02); g.setLineDash([u * 0.05, u * 0.04]);
      g.strokeRect(win.x + u * 0.04, win.y + u * 0.04, win.w - u * 0.08, win.h - u * 0.08); g.setLineDash([]);
      g.lineWidth = u * 0.03; g.beginPath();
      g.moveTo(win.x + win.w / 2 - u * 0.1, win.y + win.h / 2); g.lineTo(win.x + win.w / 2 + u * 0.1, win.y + win.h / 2);
      g.moveTo(win.x + win.w / 2, win.y + win.h / 2 - u * 0.1); g.lineTo(win.x + win.w / 2, win.y + win.h / 2 + u * 0.1); g.stroke();
    }
  }
  g.restore();
  if (piece.loaded) g.drawImage(piece.loaded, 0, 0, 100 * aspect, 100);
  piece.over?.(g);
  g.restore();
}

/** A small preview image of a piece (for the drawer), as a data URL. */
const previews = new Map();
export function piecePreview(kit, kind, piece, height = 120) {
  const key = `${kit.theme.id}/${kind}/${piece.id}@${height}`;
  if (!previews.has(key)) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    if (kind === 'background') {
      c.width = Math.round(height * 0.5625); c.height = height;
      drawBackground(g, piece, c.width, c.height, kit.theme);
    } else {
      const aspect = piece.aspect ?? 1;
      c.width = Math.round(height * aspect); c.height = height;
      if (kind === 'sticker') drawSticker(g, piece, { cx: c.width / 2, cy: height / 2, w: c.width * 0.92 });
      else drawHolder(g, piece, { rot: 0 }, { cx: c.width / 2, cy: height / 2, w: c.width * 0.92 }, null, true);
    }
    previews.set(key, c.toDataURL('image/png'));
  }
  return previews.get(key);
}

/** Bitmaps for every strip the page uses. getStrip: (id) → record or null. */
export async function loadMedia(page, getStrip, cache = new Map()) {
  const ids = [...new Set(page.items.map((i) => i.fill?.stripId).filter(Boolean))];
  await Promise.all(ids.filter((id) => !cache.has(id)).map(async (id) => {
    const rec = await getStrip(id);
    if (rec) cache.set(id, { bitmap: await createImageBitmap(rec.blob), layout: rec.layout });
  }));
  return cache;
}

/** A small picture of the page (for the gallery list). */
export function pageThumb(page, kit, media, width = 360) {
  const S = SIZES[page.size] ?? SIZES['9:16'];
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round((width * S.height) / S.width);
  const g = c.getContext('2d');
  g.scale(width / S.width, width / S.width);
  renderPage(g, page, S.width, S.height, kit, media);
  return new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.85));
}

/** The finished page as a JPEG blob at full size. */
export async function exportPage(page, kit, media) {
  const { width, height } = SIZES[page.size] ?? SIZES['9:16'];
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  renderPage(c.getContext('2d'), page, width, height, kit, media);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/jpeg', 0.92));
}
