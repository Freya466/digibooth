// Decorations for the printed strip: each theme's frames, stickers, caption style and date stamp.
//
// A theme lists its decor module in theme.json ("decor": "decor.js"). The module exports (all optional):
//   fonts     ['600 40px "Fredoka"', ...]          fonts to load before drawing
//   frames    [{ id, name, colors?, under?, over?, images? }]
//               colors: { paper, ink, muted } for the paper and the footer text
//               under(ctx, geo) paints before the photos, over(ctx, geo) after them (geo: see geometry() below)
//               images: { strip: 'frames/x-strip.png', grid: '...' } a transparent PNG laid over the whole print
//               textures: { name: 'collage/backgrounds/x.webp' } pictures the frame paints with (this.tex.name);
//               paintTexture() below covers an area with one
//   stickers  [{ id, name, aspect?, draw?(g), image? }]
//               draw(g) paints into a box 100 units tall and 100 × aspect wide (origin top left);
//               image: 'stickers/x.png' instead of draw
//   caption   { font(px) -> CSS font string, color? }
//   dateStamp(ctx, geo, date) draws the date itself (e.g. on a photo); otherwise the footer shows it
// Paths are relative to the theme folder. The engine never knows which theme it is drawing.

const modules = new Map();
const images = new Map();

function loadImage(url) {
  if (!images.has(url)) {
    images.set(url, new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Could not load ${url}`));
      img.src = url;
    }));
  }
  return images.get(url);
}

const PLAIN = { id: 'plain', name: 'Plain' };

/** The theme's decor, with image paths resolved and fonts and images loaded. */
export async function loadDecor(theme) {
  if (modules.has(theme.id)) return modules.get(theme.id);
  const job = (async () => {
    let mod = {};
    if (theme.decor) {
      try { mod = await import(new URL(theme.base + theme.decor, document.baseURI).href); }
      catch (err) { console.warn('Decor did not load', err); }
    }
    const url = (p) => new URL(theme.base + p, document.baseURI).href;
    const frames = [PLAIN, ...(mod.frames ?? []).filter((f) => f.id !== 'plain')];
    const stickers = mod.stickers ?? [];
    await Promise.all([
      ...(mod.fonts ?? []).map((f) => document.fonts.load(f).catch(() => {})),
      ...frames.flatMap((f) => Object.entries(f.images ?? {}).map(async ([k, p]) => {
        try { f.loaded = { ...f.loaded, [k]: await loadImage(url(p)) }; } catch (err) { console.warn(err); }
      })),
      ...frames.flatMap((f) => Object.entries(f.textures ?? {}).map(async ([k, p]) => {
        try { f.tex = { ...f.tex, [k]: await loadImage(url(p)) }; } catch (err) { console.warn(err); }
      })),
      ...stickers.filter((s) => s.image).map(async (s) => {
        try { s.loaded = await loadImage(url(s.image)); s.aspect ??= s.loaded.width / s.loaded.height; } catch (err) { console.warn(err); }
      }),
    ]);
    return { frames, stickers, caption: mod.caption ?? null, dateStamp: mod.dateStamp ?? null };
  })();
  modules.set(theme.id, job);
  return job;
}

/**
 * Covers (x, y, w, h) with a photo texture: scaled to the width, repeated downwards, every other copy flipped so
 * the joins meet edge to edge.
 */
export function paintTexture(ctx, img, x, y, w, h) {
  if (!img) return false;
  const th = (img.height * w) / img.width;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let k = 0, ty = y; ty < y + h; k++, ty += th) {
    ctx.save();
    if (k % 2) { ctx.translate(0, ty * 2 + th); ctx.scale(1, -1); }
    ctx.drawImage(img, x, ty, w, th);
    ctx.restore();
  }
  ctx.restore();
  return true;
}

/** Draws a sticker centred at (cx, cy), w wide, turned by rot radians. */
export function drawSticker(ctx, def, { cx, cy, w, rot = 0 }) {
  const aspect = def.aspect ?? 1;
  const h = w / aspect;
  // A drawn sticker paints on its own canvas at the size it is printed (sharp, and effects such as
  // destination-out only touch the sticker), then is placed.
  let art = def.loaded;
  if (!art && def.draw) {
    const k = ctx.getTransform().a || 1;   // pixels per unit of the target (the preview prints scaled)
    art = document.createElement('canvas');
    art.width = Math.max(1, Math.ceil(w * k));
    art.height = Math.max(1, Math.ceil(h * k));
    const g = art.getContext('2d');
    g.scale(art.height / 100, art.height / 100);
    def.draw(g);
  }
  if (!art) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.drawImage(art, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/** A sticker as an image (data URL) for the on-screen editor and the picker. */
const thumbs = new Map();
export function stickerImage(def, height = 160) {
  const key = `${def.id}@${height}`;
  if (!thumbs.has(key)) {
    const aspect = def.aspect ?? 1;
    const c = document.createElement('canvas');   // exactly the sticker's box: stickers draw inside it
    c.width = Math.round(height * aspect);
    c.height = height;
    const g = c.getContext('2d');
    drawSticker(g, def, { cx: c.width / 2, cy: c.height / 2, w: height * aspect });
    thumbs.set(key, c.toDataURL('image/png'));
  }
  return thumbs.get(key);
}
