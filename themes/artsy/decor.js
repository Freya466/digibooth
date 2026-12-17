// A Little Artsy: frames, stickers, caption and date stamp for the printed strip (js/decor.js describes the contract).
// Design rules: docs/STYLE.md section 7. Cream, sage and burgundy; lace, gingham, gilt and pressed flowers as materials.
// Every word here is invented; no real brands, postal services or anyone's handwriting.

import { paintTexture } from '../../js/decor.js';

const BURGUNDY = '#7a2233', CREAM = '#fbf6ec', INK = '#2e221c', SAGE = '#a3ad8f', SAGE_DARK = '#6f7d5f', LEAF = '#5d7048';
const ROSE = '#d9a5a8', ROSE_DARK = '#b9707a', BRASS = '#b8914a', BRASS_LIGHT = '#e2c27f', BRASS_DARK = '#7e5f27', LACE = '#fffaf0', KRAFT = '#c49a6c';
const SERIF = "'Cormorant Garamond', Georgia, serif", SANS = "'Archivo', system-ui, sans-serif", HAND = "'Homemade Apple', cursive";

export const fonts = ['700 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"', '400 40px "Homemade Apple"', '800 40px "Archivo"'];

export const caption = { font: (px) => `italic 600 ${Math.round(px * 1.15)}px ${SERIF}`, color: BURGUNDY };

/** A round postmark in faded burgundy ink with wavy cancel lines, over the corner of the last photo. */
export function dateStamp(ctx, { slots }, date) {
  const s = slots[slots.length - 1];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const r = Math.min(s.w, s.h) * 0.16;
  ctx.save();
  ctx.translate(s.x + s.w - r * 1.6, s.y + s.h - r * 1.35);
  ctx.rotate(-0.12);
  ctx.globalAlpha = 0.82;
  ctx.strokeStyle = BURGUNDY; ctx.fillStyle = BURGUNDY;
  ctx.lineWidth = r * 0.07;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.lineWidth = r * 0.035;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, 7); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(r * 0.2)}px ${SANS}`;
  ctx.fillText('DIGIBOOTH', 0, -r * 0.5);
  ctx.font = `700 ${Math.round(r * 0.34)}px ${SERIF}`;
  ctx.fillText(`${date.getDate()} ${months[date.getMonth()]}`, 0, r * 0.02);
  ctx.font = `800 ${Math.round(r * 0.2)}px ${SANS}`;
  ctx.fillText(String(date.getFullYear()), 0, r * 0.5);
  ctx.lineWidth = r * 0.06;   // wavy cancel lines to the left
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    for (let x = -r * 3.4; x <= -r * 1.15; x += r * 0.05) ctx.lineTo(x, k * r * 0.32 + Math.sin(x / (r * 0.18)) * r * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- shared drawing -----------------------------------------------------------------------------------------------
const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// lace: scallops along a horizontal edge (y), hanging down (dir 1) or up (-1), with a row of pierced holes
const laceH = (g, x0, x1, y, s, dir = 1) => {
  g.fillStyle = LACE;
  g.beginPath(); g.moveTo(x0, y);
  for (let x = x0; x < x1; x += s) g.arc(x + s / 2, y, s / 2, Math.PI, 0, dir > 0);
  g.lineTo(x1, y); g.closePath(); g.fill();
  g.fillStyle = 'rgba(160,140,110,0.4)';
  for (let x = x0 + s / 2; x < x1; x += s) { g.beginPath(); g.arc(x, y + dir * s * 0.22, s * 0.09, 0, 7); g.fill(); }
};
const laceV = (g, x, y0, y1, s, dir = 1) => {
  g.fillStyle = LACE;
  g.beginPath(); g.moveTo(x, y0);
  for (let y = y0; y < y1; y += s) g.arc(x, y + s / 2, s / 2, -Math.PI / 2, Math.PI / 2, dir < 0);
  g.lineTo(x, y1); g.closePath(); g.fill();
  g.fillStyle = 'rgba(160,140,110,0.4)';
  for (let y = y0 + s / 2; y < y1; y += s) { g.beginPath(); g.arc(x + dir * s * 0.22, y, s * 0.09, 0, 7); g.fill(); }
};
// a doily: a scalloped round mat with rings of pierced holes
const doily = (g, cx, cy, rx, ry) => {
  const n = 28;
  g.fillStyle = LACE;
  g.beginPath();
  for (let i = 0; i <= n * 8; i++) { const a = (i / (n * 8)) * Math.PI * 2, k = 1 + 0.06 * Math.abs(Math.sin(a * n / 2)); g.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); }
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(170,150,120,0.35)';
  for (const ring of [0.94, 0.86]) for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * rx * ring, cy + Math.sin(a) * ry * ring, Math.min(rx, ry) * 0.012, 0, 7); g.fill(); }
};
const gingham = (g, x, y, w, h, cell, color = BURGUNDY, ground = LACE) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = ground; g.fillRect(x, y, w, h);
  g.fillStyle = color; g.globalAlpha = 0.32;
  for (let i = 0; i * cell < w + cell; i += 2) g.fillRect(x + i * cell, y, cell, h);
  for (let j = 0; j * cell < h + cell; j += 2) g.fillRect(x, y + j * cell, w, cell);
  g.restore();
};
const giltGradient = (g, x0, y0, x1, y1) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  [[0, BRASS_DARK], [0.22, BRASS_LIGHT], [0.45, BRASS], [0.62, '#f3dba0'], [0.82, BRASS], [1, BRASS_DARK]].forEach(([t, c]) => gr.addColorStop(t, c));
  return gr;
};
const washi = (g, cx, cy, w, h, rot, color) => {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = color; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = -w / 2; i < w / 2; i += h * 0.5) g.fillRect(i, -h / 2, h * 0.2, h);
  g.restore();
};
// a pressed flower: five soft petals, a centre and a short stem with two leaves
const flower = (g, cx, cy, r, petal = ROSE, centre = '#e8c86a', rot = 0) => {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.strokeStyle = LEAF; g.lineWidth = r * 0.12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, r * 0.5); g.quadraticCurveTo(r * 0.3, r * 1.5, -r * 0.1, r * 2.4); g.stroke();
  g.fillStyle = LEAF;
  g.beginPath(); g.ellipse(r * 0.45, r * 1.45, r * 0.45, r * 0.17, -0.6, 0, 7); g.fill();
  g.beginPath(); g.ellipse(-r * 0.3, r * 1.85, r * 0.4, r * 0.15, 0.6, 0, 7); g.fill();
  g.fillStyle = petal;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.55, r * 0.38, a, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.25, r * 0.12, a, 0, 7); g.fill(); }
  g.fillStyle = centre; g.beginPath(); g.arc(0, 0, r * 0.26, 0, 7); g.fill();
  g.restore();
};
const heartPath = (g, cx, cy, s) => {
  g.beginPath(); g.moveTo(cx, cy + s * 0.9);
  g.bezierCurveTo(cx - s * 1.3, cy, cx - s * 0.8, cy - s * 0.95, cx, cy - s * 0.35);
  g.bezierCurveTo(cx + s * 0.8, cy - s * 0.95, cx + s * 1.3, cy, cx, cy + s * 0.9);
  g.closePath();
};
const starPath = (g, cx, cy, r, inner = 0.45) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath();
};
const bowShape = (g, cx, cy, s, color) => {
  g.fillStyle = color;
  g.beginPath(); g.moveTo(cx, cy); g.bezierCurveTo(cx - s * 1.5, cy - s * 1.0, cx - s * 1.6, cy + s * 0.9, cx, cy); g.fill();
  g.beginPath(); g.moveTo(cx, cy); g.bezierCurveTo(cx + s * 1.5, cy - s * 1.0, cx + s * 1.6, cy + s * 0.9, cx, cy); g.fill();
  g.beginPath(); g.moveTo(cx - s * 0.12, cy); g.lineTo(cx - s * 0.75, cy + s * 1.55); g.lineTo(cx - s * 0.42, cy + s * 1.42); g.lineTo(cx, cy + s * 0.2);
  g.lineTo(cx + s * 0.42, cy + s * 1.42); g.lineTo(cx + s * 0.75, cy + s * 1.55); g.lineTo(cx + s * 0.12, cy); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.ellipse(cx - s * 0.7, cy - s * 0.18, s * 0.42, s * 0.12, -0.3, 0, 7); g.fill();
  g.beginPath(); g.ellipse(cx + s * 0.7, cy - s * 0.18, s * 0.42, s * 0.12, 0.3, 0, 7); g.fill();
  g.fillStyle = color; g.beginPath(); g.ellipse(cx, cy, s * 0.26, s * 0.3, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(cx, cy + s * 0.08, s * 0.2, s * 0.12, 0, 0, 7); g.fill();
};

// ---- frames -------------------------------------------------------------------------------------------------------
export const frames = [
  {
    id: 'doily',
    name: 'Lace doily',
    colors: { paper: '#efe4cf', ink: INK, muted: '#7d6b5c' },
    under(ctx, { width, height, slots }) {
      ctx.fillStyle = '#efe4cf'; ctx.fillRect(0, 0, width, height);
      const r = rng(17);   // faint paper fibres
      ctx.fillStyle = 'rgba(120,95,70,0.06)';
      for (let i = 0; i < width * height / 900; i++) ctx.fillRect(r() * width, r() * height, 2 + r() * 6, 1);
      slots.forEach((s) => {   // a round doily behind each photo, and a cream mat
        ctx.save(); ctx.shadowColor = 'rgba(80,60,40,0.18)'; ctx.shadowBlur = width * 0.01;
        doily(ctx, s.x + s.w / 2, s.y + s.h / 2, s.w * 0.66, s.h * 0.66);
        ctx.restore();
        const m = Math.round(Math.min(s.w, s.h) * 0.045);
        ctx.fillStyle = CREAM; ctx.fillRect(s.x - m, s.y - m, s.w + 2 * m, s.h + 2 * m);
      });
    },
    over(ctx, { width, height }) {
      const s = width * 0.045;   // lace down both long edges
      laceV(ctx, 0, 0, height, s, 1); ctx.fillStyle = LACE; ctx.fillRect(0, 0, s * 0.2, height);
      laceV(ctx, width, 0, height, s, -1); ctx.fillStyle = LACE; ctx.fillRect(width - s * 0.2, 0, s * 0.2, height);
    },
  },
  {
    id: 'gingham',
    name: 'Gingham',
    colors: { paper: LACE, ink: INK, muted: '#7d6b5c' },
    textures: { gingham: 'collage/backgrounds/rose-gingham.webp' },   // the owner's photo; drawn checks if it's missing
    under(ctx, { width, height, slots }) {
      if (!paintTexture(ctx, this.tex?.gingham, 0, 0, width, height)) gingham(ctx, 0, 0, width, height, Math.round(width * 0.03));
      slots.forEach((s) => { const m = Math.round(Math.min(s.w, s.h) * 0.05); ctx.fillStyle = CREAM; ctx.fillRect(s.x - m, s.y - m, s.w + 2 * m, s.h + 2 * m); });
    },
    over(ctx, { slots, width, footerTop, footer }) {
      const r = rng(9);
      slots.forEach((s, i) => {   // a bow at the top of every photo, alternating sides
        const cx = i % 2 ? s.x + s.w * 0.86 : s.x + s.w * 0.14;
        bowShape(ctx, cx, s.y + Math.min(s.w, s.h) * 0.02, Math.min(s.w, s.h) * 0.075, BURGUNDY);
        if (i % 2 === 0) washi(ctx, s.x + s.w * 0.85, s.y + s.h - 4, s.w * 0.24, Math.max(24, s.h * 0.065), -0.3 + r() * 0.1, 'rgba(217,165,168,0.8)');
      });
      ctx.fillStyle = 'rgba(255,250,240,0.92)';   // keep the watermark readable on the checks
      ctx.beginPath(); ctx.roundRect(width * 0.16, footerTop + footer * 0.1, width * 0.68, footer * 0.84, 12); ctx.fill();
    },
  },
  {
    id: 'gilt',
    name: 'Gilt',
    colors: { paper: '#4a1420', ink: '#f6e6c8', muted: '#d9b98a' },
    textures: { velvet: 'collage/backgrounds/burgundy-corduroy.webp' },   // the owner's photo; drawn velvet if it's missing
    under(ctx, { width, height, slots }) {
      if (!paintTexture(ctx, this.tex?.velvet, 0, 0, width, height)) {
        const gr = ctx.createLinearGradient(0, 0, width, height);   // deep burgundy velvet
        gr.addColorStop(0, '#5c1626'); gr.addColorStop(0.5, '#7a2233'); gr.addColorStop(1, '#4a1120');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, width, height);
        const r = rng(23); ctx.fillStyle = 'rgba(0,0,0,0.08)';
        for (let i = 0; i < width * height / 500; i++) ctx.fillRect(r() * width, r() * height, 1.5, 1.5);
      }
      slots.forEach((s) => {   // an ornate gilt frame round each photo
        const b = Math.round(Math.min(s.w, s.h) * 0.05);
        ctx.save(); ctx.shadowColor = 'rgba(20,0,6,0.5)'; ctx.shadowBlur = b * 0.8; ctx.shadowOffsetY = b * 0.2;
        ctx.fillStyle = giltGradient(ctx, s.x - b, s.y - b, s.x + s.w + b, s.y + s.h + b);
        ctx.beginPath(); ctx.roundRect(s.x - b, s.y - b, s.w + 2 * b, s.h + 2 * b, b * 0.35); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(126,95,39,0.6)'; ctx.lineWidth = Math.max(2, b * 0.08);
        ctx.strokeRect(s.x - b * 0.55, s.y - b * 0.55, s.w + b * 1.1, s.h + b * 1.1);
        ctx.fillStyle = 'rgba(255,240,200,0.55)';   // beading
        const step = b * 0.42;
        for (let x = s.x - b * 0.78; x < s.x + s.w + b * 0.8; x += step) for (const y of [s.y - b * 0.78, s.y + s.h + b * 0.78]) { ctx.beginPath(); ctx.arc(x, y, b * 0.09, 0, 7); ctx.fill(); }
        for (let y = s.y - b * 0.78; y < s.y + s.h + b * 0.8; y += step) for (const x of [s.x - b * 0.78, s.x + s.w + b * 0.78]) { ctx.beginPath(); ctx.arc(x, y, b * 0.09, 0, 7); ctx.fill(); }
        for (const [cx, cy] of [[s.x - b * 0.5, s.y - b * 0.5], [s.x + s.w + b * 0.5, s.y - b * 0.5], [s.x - b * 0.5, s.y + s.h + b * 0.5], [s.x + s.w + b * 0.5, s.y + s.h + b * 0.5]]) {
          ctx.fillStyle = giltGradient(ctx, cx - b, cy - b, cx + b, cy + b);   // corner rosettes
          ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.moveTo(cx, cy); ctx.ellipse(cx + Math.cos(a) * b * 0.35, cy + Math.sin(a) * b * 0.35, b * 0.32, b * 0.2, a, 0, 7); } ctx.fill();
          ctx.fillStyle = BRASS_DARK; ctx.beginPath(); ctx.arc(cx, cy, b * 0.16, 0, 7); ctx.fill();
        }
      });
    },
  },
  {
    id: 'journal',
    name: 'Journal',
    colors: { paper: '#f7f0e2', ink: INK, muted: '#7d6b5c' },
    under(ctx, { width, height, slots }) {
      ctx.fillStyle = '#f7f0e2'; ctx.fillRect(0, 0, width, height);
      const line = width * 0.045;   // ruled lines and a red margin, like a notebook page
      ctx.strokeStyle = 'rgba(110,140,170,0.35)'; ctx.lineWidth = Math.max(1.5, width * 0.0016);
      for (let y = line * 2; y < height; y += line) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(190,80,90,0.5)'; ctx.beginPath(); ctx.moveTo(width * 0.08, 0); ctx.lineTo(width * 0.08, height); ctx.stroke();
      ctx.fillStyle = '#e4d6bb';   // punched holes along the margin
      for (let y = line * 1.5; y < height; y += line * 4) { ctx.beginPath(); ctx.arc(width * 0.035, y, width * 0.012, 0, 7); ctx.fill(); }
      const r = rng(3), notes = ['you & me', 'best day', 'keep this one', 'so happy', 'sunday', 'xo'];
      slots.forEach((s, i) => {   // a small handwritten note beside each photo
        ctx.save(); ctx.translate(s.x + s.w * (i % 2 ? 0.08 : 0.92), s.y + s.h + line * 0.55); ctx.rotate((r() - 0.5) * 0.08);
        ctx.font = `400 ${Math.round(line * 0.42)}px ${HAND}`; ctx.fillStyle = '#3a2c5a'; ctx.textAlign = i % 2 ? 'left' : 'right'; ctx.textBaseline = 'middle';
        if (s.h > line * 3) ctx.fillText(notes[i % notes.length], 0, 0);
        ctx.restore();
      });
    },
    over(ctx, { slots }) {
      const r = rng(11);
      slots.forEach((s, i) => {   // kraft photo corners and a pressed flower on the first photo
        const c = Math.min(s.w, s.h) * 0.12;
        ctx.fillStyle = KRAFT;
        for (const [x, y, sx, sy] of [[s.x, s.y, 1, 1], [s.x + s.w, s.y, -1, 1], [s.x, s.y + s.h, 1, -1], [s.x + s.w, s.y + s.h, -1, -1]]) {
          ctx.beginPath(); ctx.moveTo(x - sx * c * 0.15, y - sy * c * 0.15); ctx.lineTo(x + sx * c, y - sy * c * 0.15); ctx.lineTo(x - sx * c * 0.15, y + sy * c); ctx.closePath(); ctx.fill();
        }
        if (i === 0) flower(ctx, s.x + s.w * 0.86, s.y + s.h * 0.12, Math.min(s.w, s.h) * 0.07, ROSE, '#e8c86a', 0.3 + r() * 0.2);
      });
    },
  },
];

// ---- stickers (each draws into a box 100 units tall, 100 × aspect wide) -------------------------------------------
export const stickers = [
  { id: 'pressed-rose', name: 'Pressed flower', aspect: 0.7, draw(g) { flower(g, 35, 30, 22, ROSE, '#e8c86a', 0.1); } },
  { id: 'pressed-violet', name: 'Violet', aspect: 0.7, draw(g) { flower(g, 35, 30, 20, '#9c8ac4', '#f3d36a', -0.15); } },
  {
    id: 'fern', name: 'Pressed fern', aspect: 0.55,
    draw(g) {
      g.strokeStyle = LEAF; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(27, 98); g.quadraticCurveTo(22, 50, 30, 4); g.stroke();
      g.fillStyle = LEAF;
      for (let i = 0; i < 11; i++) { const y = 90 - i * 8, l = 18 - i * 1.2, x = 26 + i * 0.3; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * l * 0.5, y - 2, l * 0.5, 3, s * -0.5, 0, 7); g.fill(); } }
    },
  },
  { id: 'bow', name: 'Satin bow', aspect: 1.2, draw(g) { bowShape(g, 60, 36, 32, BURGUNDY); } },
  { id: 'bow-rose', name: 'Pink bow', aspect: 1.2, draw(g) { bowShape(g, 60, 36, 32, ROSE); } },
  {
    id: 'locket', name: 'Heart locket', aspect: 0.8,
    draw(g) {
      g.strokeStyle = BRASS; g.lineWidth = 2;
      for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(40 + Math.sin(i * 0.4) * (14 - i), 2 + i * 2.2, 1.8, 1.2, 0, 0, 7); g.stroke(); }
      heartPath(g, 40, 64, 30); g.fillStyle = giltGradient(g, 10, 36, 70, 96); g.fill();
      g.lineWidth = 2; g.strokeStyle = BRASS_DARK; heartPath(g, 40, 64, 30); g.stroke();
      heartPath(g, 40, 64, 21); g.strokeStyle = 'rgba(126,95,39,0.6)'; g.stroke();
      flower(g, 40, 61, 6, 'rgba(255,240,210,0.7)', 'rgba(126,95,39,0.6)');
      g.fillStyle = BRASS; g.beginPath(); g.arc(40, 36, 4, 0, 7); g.fill();
    },
  },
  {
    id: 'wax-seal', name: 'Wax seal',
    draw(g) {
      const r = rng(4);
      g.fillStyle = BURGUNDY; g.beginPath();
      for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, rr = 44 + (r() - 0.5) * 7; g.lineTo(50 + Math.cos(a) * rr, 50 + Math.sin(a) * rr); }
      g.closePath(); g.fill();
      g.fillStyle = '#5c1626'; g.beginPath(); g.arc(50, 50, 31, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,200,200,0.3)'; g.lineWidth = 2; g.beginPath(); g.arc(50, 50, 31, 3.6, 5.4); g.stroke();
      g.fillStyle = '#9a3346'; g.font = `italic 700 40px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('D', 50, 52);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(34, 30, 10, 5, -0.6, 0, 7); g.fill();
    },
  },
  {
    id: 'stamp', name: 'Postage stamp', aspect: 0.82,
    draw(g) {
      g.fillStyle = CREAM; g.beginPath();   // perforated edge
      g.rect(4, 4, 74, 92); g.fill();
      g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out';
      for (let x = 4; x <= 78; x += 7.4) for (const y of [4, 96]) { g.beginPath(); g.arc(x, y, 2.8, 0, 7); g.fill(); }
      for (let y = 4; y <= 96; y += 7.6) for (const x of [4, 78]) { g.beginPath(); g.arc(x, y, 2.8, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = SAGE; g.fillRect(11, 11, 60, 66);
      flower(g, 41, 34, 12, ROSE, '#e8c86a');
      g.fillStyle = INK; g.font = `700 12px ${SERIF}`; g.textAlign = 'center'; g.fillText('14', 22, 26);
      g.font = `800 7px ${SANS}`; g.fillText('LITTLE POST', 41, 87);
    },
  },
  {
    id: 'paperclip', name: 'Paperclip', aspect: 0.42,
    draw(g) {
      g.strokeStyle = '#9aa0a6'; g.lineWidth = 4.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(14, 80); g.lineTo(14, 18); g.arc(21, 18, 7, Math.PI, 0); g.lineTo(28, 88); g.arc(19, 88, 9, 0, Math.PI); g.lineTo(10, 26); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(13, 70); g.lineTo(13, 24); g.stroke();
    },
  },
  {
    id: 'button', name: 'Button',
    draw(g) {
      g.fillStyle = SAGE_DARK; g.beginPath(); g.arc(50, 50, 42, 0, 7); g.fill();
      g.fillStyle = SAGE; g.beginPath(); g.arc(50, 50, 34, 0, 7); g.fill();
      g.fillStyle = SAGE_DARK; for (const [x, y] of [[40, 40], [60, 40], [40, 60], [60, 60]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      g.strokeStyle = CREAM; g.lineWidth = 2.5; g.beginPath(); g.moveTo(40, 40); g.lineTo(60, 60); g.moveTo(60, 40); g.lineTo(40, 60); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(36, 26, 12, 5, -0.5, 0, 7); g.fill();
    },
  },
  {
    id: 'receipt', name: 'Sweet receipt', aspect: 0.62,
    draw(g) {
      g.fillStyle = '#fbf8f0'; g.beginPath(); g.moveTo(4, 2); g.lineTo(58, 2);
      for (let x = 58; x >= 4; x -= 6) g.lineTo(x - 3, 98 - (x % 12 ? 0 : 4));
      g.closePath(); g.fill();
      g.fillStyle = INK; g.textAlign = 'center';
      g.font = `800 6.4px ${SANS}`; g.fillText('THE LITTLE SHOP', 31, 13);
      g.font = `600 5px ${SANS}`; g.textAlign = 'left';
      [['1 x hugs', '0.00'], ['2 x laughs', '0.00'], ['1 x sunset', '0.00'], ['4 x photos', 'priceless']].forEach(([a, b], i) => { g.fillText(a, 9, 28 + i * 10); g.textAlign = 'right'; g.fillText(b, 54, 28 + i * 10); g.textAlign = 'left'; });
      g.fillRect(9, 70, 45, 0.8);
      g.font = `800 6px ${SANS}`; g.fillText('TOTAL', 9, 79); g.textAlign = 'right'; g.fillText('♥', 54, 79);
      g.textAlign = 'center'; g.font = `400 5px ${HAND}`; g.fillStyle = BURGUNDY; g.fillText('thank you', 31, 90);
    },
  },
  {
    id: 'label', name: 'Label: forever', aspect: 2.8,
    draw(g) {
      g.fillStyle = BURGUNDY; g.beginPath(); g.roundRect(4, 30, 272, 40, 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(4, 30, 272, 8);
      g.fillStyle = LACE; g.font = `800 26px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.letterSpacing = '6px'; g.fillText('FOREVER', 140, 51); g.letterSpacing = '0px';
    },
  },
  {
    id: 'label-us', name: 'Label: just us', aspect: 2.6,
    draw(g) {
      g.fillStyle = SAGE_DARK; g.beginPath(); g.roundRect(4, 30, 252, 40, 5); g.fill();
      g.fillStyle = LACE; g.font = `800 24px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.letterSpacing = '5px'; g.fillText('JUST US', 130, 51); g.letterSpacing = '0px';
    },
  },
  {
    id: 'kraft-tag', name: 'Kraft tag', aspect: 1.7,
    draw(g) {
      g.fillStyle = KRAFT; g.beginPath(); g.moveTo(34, 18); g.lineTo(166, 18); g.lineTo(166, 82); g.lineTo(34, 82); g.lineTo(6, 50); g.closePath(); g.fill();
      g.fillStyle = CREAM; g.beginPath(); g.arc(26, 50, 5, 0, 7); g.fill();
      g.strokeStyle = BURGUNDY; g.lineWidth = 2.5; g.beginPath(); g.arc(26, 50, 7, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(20, 46); g.bezierCurveTo(8, 30, 2, 12, 12, 4); g.stroke();
      g.fillStyle = INK; g.font = `400 17px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('for you', 100, 52);
    },
  },
  {
    id: 'gold-star', name: 'Gold star',
    draw(g) { starPath(g, 50, 53, 46, 0.48); g.fillStyle = giltGradient(g, 4, 6, 96, 98); g.fill(); g.lineWidth = 2; g.strokeStyle = BRASS_DARK; g.stroke(); },
  },
  {
    id: 'map-scrap', name: 'Map scrap', aspect: 1.3,
    draw(g) {
      const r = rng(8);
      g.fillStyle = '#ece2c6'; g.beginPath();
      for (let t = 0; t <= 1; t += 0.05) g.lineTo(4 + t * 122, 6 + r() * 4);
      for (let t = 0; t <= 1; t += 0.05) g.lineTo(126 - r() * 4, 6 + t * 88);
      for (let t = 1; t >= 0; t -= 0.05) g.lineTo(4 + t * 122, 94 - r() * 4);
      for (let t = 1; t >= 0; t -= 0.05) g.lineTo(4 + r() * 4, 6 + t * 88);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(122,106,80,0.45)'; g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(8, 20 + i * 16); g.bezierCurveTo(40, 10 + i * 18, 80, 30 + i * 14, 122, 18 + i * 16); g.stroke(); }
      g.strokeStyle = '#7da0b8'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 70); g.bezierCurveTo(40, 60, 60, 86, 120, 66); g.stroke();
      g.strokeStyle = BURGUNDY; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(26, 30); g.bezierCurveTo(50, 50, 80, 26, 98, 46); g.stroke(); g.setLineDash([]);
      heartPath(g, 98, 46, 7); g.fillStyle = BURGUNDY; g.fill();
      g.fillStyle = INK; g.font = `italic 600 11px ${SERIF}`; g.fillText('here', 56, 86);
    },
  },
  {
    id: 'washi-rose', name: 'Washi tape', aspect: 3,
    draw(g) {
      g.save(); g.beginPath();
      g.moveTo(6, 30); for (let y = 30; y <= 70; y += 5) g.lineTo(y % 10 ? 10 : 4, y);
      g.lineTo(294, 70); for (let y = 70; y >= 30; y -= 5) g.lineTo(y % 10 ? 290 : 296, y);
      g.closePath(); g.clip();
      g.fillStyle = 'rgba(217,165,168,0.85)'; g.fillRect(0, 28, 300, 44);
      g.fillStyle = 'rgba(255,255,255,0.45)'; for (let x = 12; x < 300; x += 26) { g.beginPath(); g.arc(x, 50, 5, 0, 7); g.fill(); }
      g.restore();
    },
  },
];
