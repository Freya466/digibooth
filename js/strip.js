// Strip layouts and the compositor that prints the final image.

import { coverCrop } from './filters/engine.js';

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
export async function composeStrip({ shots, layoutId, renderer, filter, lut, theme, date = new Date() }) {
  const def = LAYOUTS[layoutId];
  const colors = { paper: '#ffffff', ink: '#000000', muted: '#666666', ...theme.strip };
  const canvas = document.createElement('canvas');
  canvas.width = def.width;
  canvas.height = def.height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, def.width, def.height);

  renderer.setFilter(filter, lut); // No await between this and the renders below.
  def.slots.forEach((slot, i) => {
    const shot = shots[i];
    if (!shot) return;
    renderer.render(shot, {
      width: slot.w,
      height: slot.h,
      crop: coverCrop(shot.width, shot.height, slot.w, slot.h),
      seed: i * 17.3 + 1,
    });
    // Draw straight after rendering, while the WebGL frame is still valid.
    ctx.drawImage(renderer.canvas, slot.x, slot.y, slot.w, slot.h);
  });

  // Footer: calligraphy watermark and the date, sized from the footer height
  // so every layout keeps the same clear gap between them.
  const footerTop = def.height - def.footer;
  const markSize = Math.round(def.footer * 0.4);
  const dateSize = Math.round(def.footer * 0.08);
  const bodyFont = getComputedStyle(document.documentElement).getPropertyValue('--f-body').trim() || 'sans-serif';
  await Promise.all([
    document.fonts.load(`${markSize}px "${WATERMARK_FONT}"`),
    document.fonts.load(`${dateSize}px ${bodyFont}`),
  ]).catch(() => {});

  ctx.fillStyle = colors.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${markSize}px "${WATERMARK_FONT}", cursive`;
  ctx.fillText('Digibooth', def.width / 2, footerTop + def.footer * 0.5);

  ctx.fillStyle = colors.muted;
  ctx.font = `${dateSize}px ${bodyFont}`;
  const stamp = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.fillText(stamp, def.width / 2, footerTop + def.footer * 0.86);

  return canvas;
}

export function toBlob(canvas, type = 'image/jpeg', quality = 0.92) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image'))), type, quality));
}
