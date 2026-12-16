// Strip layouts and the compositor that prints the final image.

import { coverCrop } from './filters/engine.js';
import { drawSticker } from './decor.js';

const WATERMARK_FONT = 'Pinyon Script';

function layout(def) {
  const { width, height, margin, gap, footer, columns, shots } = def;
  const rows = shots / columns;
  const slotW = Math.round((width - margin * 2 - gap * (columns - 1)) / columns);
  const slotH = Math.round((height - margin - footer - gap * (rows - 1)) / rows);
  const slots = Array.from({ length: shots }, (_, i) => ({
    x: margin + (i % columns) * (slotW + gap),
    y: margin + Math.floor(i / columns) * (slotH + gap),
    w: slotW,
    h: slotH,
  }));
  return { ...def, slots, aspect: slotW / slotH };
}

// Strip: 2×6 in at 600 dpi. Grid: 4×5.3 in card.
export const LAYOUTS = {
  strip: layout({ id: 'strip', name: 'Strip of four', width: 1200, height: 3600, margin: 60, gap: 36, footer: 360, columns: 1, shots: 4 }),
  grid: layout({ id: 'grid', name: 'Grid of four', width: 1800, height: 2400, margin: 60, gap: 36, footer: 360, columns: 2, shots: 4 }),
};

// Prints the strip. shots: canvases (already mirrored like the preview).
// renderer: a FilterRenderer; filter + lut: the chosen filter (lut may be null).
// decor: the theme's loaded decor (js/decor.js); look: { frame, stickers, caption, showDate } chosen by the user.
// scale < 1 prints a smaller copy for the on-screen editor (the decor still draws in print coordinates).
// Order: paper, frame under, photos, frame over, date stamp, footer, stickers.
export async function composeStrip({ shots, layoutId, renderer, filter, lut, theme, decor = null, look = {}, scale = 1, withStickers = true, date = new Date() }) {
  const def = LAYOUTS[layoutId];
  const frame = decor?.frames.find((f) => f.id === look.frame) ?? null;
  const colors = { paper: '#ffffff', ink: '#000000', muted: '#666666', ...theme.strip, ...frame?.colors };
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(def.width * scale);
  canvas.height = Math.round(def.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const footerTop = def.height - def.footer;
  const geo = { layout: def.id, width: def.width, height: def.height, slots: def.slots, footer: def.footer, footerTop, colors };

  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, def.width, def.height);
  if (frame?.under) { ctx.save(); frame.under(ctx, geo); ctx.restore(); }

  renderer.setFilter(filter, lut); // No await between this and the renders below.
  def.slots.forEach((slot, i) => {
    const shot = shots[i];
    if (!shot) return;
    const w = Math.max(2, Math.round(slot.w * scale)), h = Math.max(2, Math.round(slot.h * scale));
    renderer.render(shot, { width: w, height: h, crop: coverCrop(shot.width, shot.height, w, h), seed: i * 17.3 + 1 });
    // Draw straight after rendering, while the WebGL frame is still valid.
    ctx.drawImage(renderer.canvas, 0, 0, w, h, slot.x, slot.y, slot.w, slot.h);
  });

  if (frame?.over) { ctx.save(); frame.over(ctx, geo); ctx.restore(); }
  const image = frame?.loaded?.[def.id];
  if (image) ctx.drawImage(image, 0, 0, def.width, def.height);

  const showDate = look.showDate !== false;
  let dateInFooter = showDate;
  if (showDate && decor?.dateStamp) { ctx.save(); decor.dateStamp(ctx, geo, date); ctx.restore(); dateInFooter = false; }

  // Footer: calligraphy watermark, the caption and the date, placed by the footer height so every
  // layout keeps the same clear gaps between them.
  const caption = (look.caption ?? '').trim();
  const markSize = Math.round(def.footer * (caption ? 0.34 : 0.4));
  const capSize = Math.round(def.footer * 0.13);
  const dateSize = Math.round(def.footer * 0.08);
  const css = getComputedStyle(document.documentElement);
  const bodyFont = css.getPropertyValue('--f-body').trim() || 'sans-serif';
  const displayFont = css.getPropertyValue('--f-display').trim() || 'serif';
  const capFont = decor?.caption?.font ? decor.caption.font(capSize) : `${capSize}px ${displayFont}`;
  await Promise.all([
    document.fonts.load(`${markSize}px "${WATERMARK_FONT}"`),
    document.fonts.load(`${dateSize}px ${bodyFont}`),
    caption ? document.fonts.load(capFont, caption) : null,
  ]).catch(() => {});

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colors.ink;
  ctx.font = `${markSize}px "${WATERMARK_FONT}", cursive`;
  ctx.fillText('Digibooth', def.width / 2, footerTop + def.footer * (caption ? 0.4 : 0.5));

  if (caption) {
    ctx.fillStyle = decor?.caption?.color ?? colors.ink;
    ctx.font = capFont;
    ctx.fillText(caption, def.width / 2, footerTop + def.footer * 0.66, def.width - 2 * def.margin);
  }

  if (dateInFooter) {
    ctx.fillStyle = colors.muted;
    ctx.font = `${dateSize}px ${bodyFont}`;
    const stamp = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    ctx.fillText(stamp, def.width / 2, footerTop + def.footer * (caption ? 0.88 : 0.86));
  }

  if (withStickers && decor) {
    for (const st of look.stickers ?? []) {
      const sd = decor.stickers.find((d) => d.id === st.id);
      if (sd) drawSticker(ctx, sd, { cx: st.x * def.width, cy: st.y * def.height, w: st.w * def.width, rot: st.rot });
    }
  }

  return canvas;
}

export function toBlob(canvas, type = 'image/jpeg', quality = 0.92) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image'))), type, quality));
}
