// Small drawing helpers for theme collage kits (themes/<id>/collage.js). Nothing theme-specific lives here.

/** A seeded random number generator (the same page always draws the same glitter). */
export function rng(seed = 1) {
  let s = (seed * 7919 + 1) >>> 0;
  const next = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 4; i++) next();
  return next;
}

/** Scatters n dots over W × H. */
export function speckle(g, W, H, n, colors, [rMin, rMax] = [0.5, 1.5], seed = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.beginPath();
    g.arc(r() * W, r() * H, rMin + r() * (rMax - rMin), 0, Math.PI * 2);
    g.fill();
  }
}

/** A four-point sparkle. */
export function sparkle(g, x, y, R, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - R);
  g.quadraticCurveTo(x, y, x + R, y);
  g.quadraticCurveTo(x, y, x, y + R);
  g.quadraticCurveTo(x, y, x - R, y);
  g.quadraticCurveTo(x, y, x, y - R);
  g.fill();
}

/** A soft drop shadow for whatever is drawn next (call clearShadow after). */
export function shadow(g, blur = 6, y = 2, alpha = 0.25) {
  g.shadowColor = `rgba(0,0,0,${alpha})`; g.shadowBlur = blur; g.shadowOffsetX = 0; g.shadowOffsetY = y;
}
export function clearShadow(g) { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }

/** A vertical linear gradient. */
export function vgrad(g, y0, y1, stops) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  return gr;
}
export function lgrad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  return gr;
}

/** Fills a rounded rectangle. */
export function rr(g, x, y, w, h, r, fill) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
}
