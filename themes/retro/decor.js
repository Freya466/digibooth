// Retro Rock: frames, stickers, caption and date stamp for the printed strip (js/decor.js describes the contract).
// Design rules: docs/STYLE.md section 6. Cream and burgundy; brass, zebra and torn paper as materials.
// Every name and word here is invented; no real bands, venues or brands.

const BURGUNDY = '#6e1d24', CREAM = '#f6efe2', INK = '#2a1712', MUSTARD = '#c8902f', BRASS = '#c39a45', ORANGE = '#ff5a26';
const SERIF = "'Fraunces', Georgia, serif", SANS = "'Archivo', system-ui, sans-serif", TYPE = "'Courier New', ui-monospace, monospace";

export const fonts = ['700 40px "Fraunces"', 'italic 600 40px "Fraunces"', '800 40px "Archivo"'];

export const caption = { font: (px) => `italic 600 ${px}px ${SERIF}`, color: BURGUNDY };

/** A rubber date stamp in faded red ink, tilted, in the corner of the last photo. */
export function dateStamp(ctx, { slots }, date) {
  const s = slots[slots.length - 1];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const text = `${String(date.getDate()).padStart(2, '0')} ${months[date.getMonth()]} '${String(date.getFullYear()).slice(2)}`;
  const size = Math.round(Math.min(s.w, s.h) * 0.075);
  ctx.save();
  ctx.font = `700 ${size}px ${TYPE}`;
  const w = ctx.measureText(text).width + size * 1.2, h = size * 1.7;
  ctx.translate(s.x + s.w - w / 2 - size * 1.1, s.y + s.h - h / 2 - size * 1.0);
  ctx.rotate(-0.06);
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#c4262e'; ctx.lineWidth = size * 0.12;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#c4262e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, size * 0.05);
  ctx.restore();
}

// ---- shared drawing -----------------------------------------------------------------------------------------------
import { paintTexture } from '../../js/decor.js';

const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// a jagged torn edge along a rectangle's border, as a closed path inside (x, y, w, h)
const tornRect = (g, x, y, w, h, tooth, seed) => {
  const r = rng(seed), j = () => (r() - 0.5) * tooth;
  g.beginPath();
  for (let t = 0; t <= w; t += tooth) g.lineTo(x + t, y + Math.abs(j()));
  for (let t = 0; t <= h; t += tooth) g.lineTo(x + w - Math.abs(j()), y + t);
  for (let t = w; t >= 0; t -= tooth) g.lineTo(x + t, y + h - Math.abs(j()));
  for (let t = h; t >= 0; t -= tooth) g.lineTo(x + Math.abs(j()), y + t);
  g.closePath();
};
// zebra stripes over a region (wavy bands)
const zebra = (g, x0, y0, w, h, band, seed) => {
  const r = rng(seed);
  g.fillStyle = '#161211';
  for (let y = y0 - band; y < y0 + h + band; y += band * (1.6 + r() * 0.8)) {
    const th = band * (0.45 + r() * 0.5), ph = r() * 6;
    g.beginPath();
    for (let x = x0; x <= x0 + w; x += 12) g.lineTo(x, y + Math.sin(x / (40 + r() * 3) + ph) * band * 0.5);
    for (let x = x0 + w; x >= x0; x -= 12) g.lineTo(x, y + th + Math.sin(x / 47 + ph + 1) * band * 0.4);
    g.closePath(); g.fill();
  }
};
const washi = (g, cx, cy, w, h, rot, color) => {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = color; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = -w / 2; i < w / 2; i += 12) g.fillRect(i, -h / 2, 5, h);
  g.restore();
};
const starPath = (g, cx, cy, r, inner = 0.45, rot = 0) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath();
};
const chrome = (g, y0, y1) => {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  [[0, '#ffffff'], [0.35, '#c9cfdb'], [0.55, '#8a92a6'], [0.75, '#eef1f6'], [1, '#9aa3b5']].forEach(([t, c]) => gr.addColorStop(t, c));
  return gr;
};

// ---- frames -------------------------------------------------------------------------------------------------------
export const frames = [
  {
    id: 'film',
    name: 'Film strip',
    colors: { paper: '#1c1414', ink: CREAM, muted: '#b9a684' },
    under(ctx, { width, height }) {
      ctx.fillStyle = BURGUNDY; ctx.fillRect(0, 0, width, height);
      const hole = Math.round(width * 0.03), gap = hole * 1.9, edge = Math.round(width * 0.025);
      ctx.fillStyle = CREAM;
      for (let y = gap * 0.5; y < height; y += gap) { ctx.beginPath(); ctx.roundRect(edge, y, hole, hole * 1.3, 4); ctx.roundRect(width - edge - hole, y, hole, hole * 1.3, 4); ctx.fill(); }
    },
    over(ctx, { slots, width }) {
      ctx.fillStyle = 'rgba(246,239,226,0.85)'; ctx.font = `800 ${Math.round(width * 0.022)}px ${SANS}`; ctx.textBaseline = 'middle';
      slots.forEach((s, i) => {
        ctx.save(); ctx.translate(s.x - width * 0.012, s.y + s.h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}A  ▸  DIGIBOOTH 400`, 0, 0); ctx.restore();
      });
    },
  },
  {
    id: 'zebra',
    name: 'Zebra',
    colors: { paper: '#f3ecdf', ink: INK, muted: '#5a4a3a' },
    textures: { zebra: 'collage/backgrounds/zebra-studs.webp' },   // the owner's zebra hide with studded stars
    under(ctx, { width, height, slots }) {
      ctx.fillStyle = '#f3ecdf'; ctx.fillRect(0, 0, width, height);
      if (!paintTexture(ctx, this.tex?.zebra, 0, 0, width, height)) zebra(ctx, 0, 0, width, height, Math.round(width * 0.045), 7);
      ctx.fillStyle = CREAM;   // a torn cream mat behind each photo
      slots.forEach((s, i) => { const m = Math.round(Math.min(s.w, s.h) * 0.06); tornRect(ctx, s.x - m, s.y - m, s.w + 2 * m, s.h + 2 * m, Math.max(8, m * 0.5), 31 + i); ctx.fill(); });
    },
    over(ctx, { width, footerTop, footer }) {
      ctx.fillStyle = 'rgba(246,239,226,0.92)';   // keep the watermark readable on the stripes
      ctx.beginPath(); ctx.roundRect(width * 0.18, footerTop + footer * 0.12, width * 0.64, footer * 0.82, 10); ctx.fill();
    },
  },
  {
    id: 'collage',
    name: 'Collage',
    colors: { paper: '#efe3c8', ink: INK, muted: '#7a6253' },
    under(ctx, { width, height }) {
      ctx.fillStyle = '#efe3c8'; ctx.fillRect(0, 0, width, height);
      const r = rng(13), cols = ['#e2d4b8', '#d8c3a0', '#f6efe2', '#c9b79c', '#e7a4a4', '#b7c4a8'];
      for (let i = 0; i < 26; i++) {   // torn paper scraps
        const w = width * (0.25 + r() * 0.4), h = w * (0.4 + r() * 0.5);
        ctx.save(); ctx.translate(r() * width, r() * height); ctx.rotate((r() - 0.5) * 0.6);
        ctx.fillStyle = cols[i % cols.length]; tornRect(ctx, -w / 2, -h / 2, w, h, 14, 50 + i); ctx.fill();
        if (i % 4 === 0) { ctx.fillStyle = 'rgba(42,23,18,0.25)'; for (let k = 0; k < 6; k++) ctx.fillRect(-w * 0.4, -h * 0.3 + k * h * 0.1, w * 0.8, 3); }
        ctx.restore();
      }
    },
    over(ctx, { slots, width, height }) {
      const r = rng(5), tapes = ['rgba(200,144,47,0.7)', 'rgba(110,29,36,0.6)', 'rgba(93,127,163,0.6)'];
      slots.forEach((s, i) => {
        washi(ctx, s.x + s.w * 0.12, s.y + 4, s.w * 0.28, Math.max(26, s.h * 0.07), -0.35 + r() * 0.15, tapes[i % 3]);
        washi(ctx, s.x + s.w * 0.88, s.y + s.h - 4, s.w * 0.28, Math.max(26, s.h * 0.07), -0.35 + r() * 0.15, tapes[(i + 1) % 3]);
      });
      // a burgundy lace trim down both edges
      ctx.fillStyle = BURGUNDY;
      const R = width * 0.02;
      for (const x of [R * 0.6, width - R * 0.6]) for (let y = R; y < height; y += R * 1.6) { ctx.beginPath(); ctx.arc(x, y, R * 0.7, 0, 7); ctx.fill(); }
    },
  },
];

// ---- stickers (each draws into a box 100 units tall, 100 × aspect wide) -------------------------------------------
export const stickers = [
  {
    id: 'stop', name: 'Stop sign',
    draw(g) {
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(50 + Math.cos(a) * 47, 50 + Math.sin(a) * 47); }
      g.closePath(); g.fillStyle = '#ffffff'; g.fill();
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(50 + Math.cos(a) * 42, 50 + Math.sin(a) * 42); }
      g.closePath(); g.fillStyle = '#c4262e'; g.fill();
      g.fillStyle = '#ffffff'; g.font = `800 25px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 50, 52);
    },
  },
  {
    id: 'one-way', name: 'One way', aspect: 2.6,
    draw(g) {
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(3, 18, 254, 64, 6); g.fill();
      g.fillStyle = '#111111'; g.beginPath(); g.roundRect(9, 24, 242, 52, 4); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(20, 42); g.lineTo(190, 42); g.lineTo(190, 32); g.lineTo(240, 50); g.lineTo(190, 68); g.lineTo(190, 58); g.lineTo(20, 58); g.closePath(); g.fill();
      g.fillStyle = '#111111'; g.font = `800 15px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ONE WAY', 105, 51);
    },
  },
  {
    id: 'dead-end', name: 'Dead end',
    draw(g) {
      g.fillStyle = '#111'; g.beginPath(); g.moveTo(50, 1); g.lineTo(99, 50); g.lineTo(50, 99); g.lineTo(1, 50); g.closePath(); g.fill();
      g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(50, 6); g.lineTo(94, 50); g.lineTo(50, 94); g.lineTo(6, 50); g.closePath(); g.fill();
      g.fillStyle = '#111'; g.font = `800 15px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DEAD', 50, 43); g.fillText('END', 50, 60);
    },
  },
  {
    id: 'eight-ball', name: '8-ball',
    draw(g) {
      const gr = g.createRadialGradient(36, 32, 4, 50, 50, 50); gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(0.35, '#151515'); gr.addColorStop(1, '#000');
      g.fillStyle = gr; g.beginPath(); g.arc(50, 50, 47, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(46, 44, 19, 0, 7); g.fill();
      g.fillStyle = '#111'; g.font = `800 25px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', 46, 46);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(30, 24, 10, 5, -0.6, 0, 7); g.fill();
    },
  },
  {
    id: 'cassette', name: 'Cassette', aspect: 1.55,
    draw(g) {
      g.fillStyle = '#e9e1d0'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.roundRect(3, 12, 149, 80, 8); g.fill(); g.stroke();
      g.fillStyle = MUSTARD; g.fillRect(12, 20, 131, 36);
      g.fillStyle = BURGUNDY; g.fillRect(12, 20, 131, 8);
      g.fillStyle = INK; g.font = `italic 600 13px ${SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('side A · for you', 18, 40);
      g.fillStyle = '#2a1712'; g.beginPath(); g.roundRect(42, 58, 71, 20, 10); g.fill();
      g.fillStyle = CREAM; for (const x of [55, 100]) { g.beginPath(); g.arc(x, 68, 7, 0, 7); g.fill(); }
      g.fillStyle = '#cfc6b4'; g.beginPath(); g.moveTo(32, 92); g.lineTo(123, 92); g.lineTo(115, 80); g.lineTo(40, 80); g.closePath(); g.fill();
    },
  },
  {
    id: 'vinyl', name: 'Vinyl',
    draw(g) {
      g.fillStyle = '#121010'; g.beginPath(); g.arc(50, 50, 48, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 1; for (let r = 20; r < 46; r += 3) { g.beginPath(); g.arc(50, 50, r, 0, 7); g.stroke(); }
      g.fillStyle = ORANGE; g.beginPath(); g.arc(50, 50, 16, 0, 7); g.fill();
      g.fillStyle = '#121010'; g.beginPath(); g.arc(50, 50, 2.5, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 4; g.beginPath(); g.arc(50, 50, 38, -2.4, -1.6); g.stroke();
    },
  },
  { id: 'star', name: 'Chrome star', draw(g) { starPath(g, 50, 53, 47, 0.45); g.fillStyle = chrome(g, 6, 98); g.fill(); g.lineWidth = 2; g.strokeStyle = '#7d8597'; g.stroke(); } },
  {
    id: 'lips', name: 'Lips', aspect: 1.6,
    draw(g) {
      g.fillStyle = '#b3121f';
      g.beginPath(); g.moveTo(6, 50); g.bezierCurveTo(30, 16, 58, 20, 80, 34); g.bezierCurveTo(102, 20, 130, 16, 154, 50); g.bezierCurveTo(124, 92, 36, 92, 6, 50); g.fill();
      g.strokeStyle = '#5a0710'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 50); g.bezierCurveTo(50, 60, 110, 60, 150, 50); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(62, 70, 16, 5, 0.1, 0, 7); g.fill();
    },
  },
  {
    id: 'martini', name: 'Martini', aspect: 0.8,
    draw(g) {
      g.fillStyle = 'rgba(220,235,240,0.85)'; g.strokeStyle = INK; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(4, 8); g.lineTo(76, 8); g.lineTo(40, 52); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(40, 52); g.lineTo(40, 88); g.moveTo(22, 94); g.lineTo(58, 94); g.stroke();
      g.strokeStyle = '#6b8e23'; g.beginPath(); g.moveTo(58, 2); g.lineTo(34, 38); g.stroke();
      g.fillStyle = '#7aa03a'; g.beginPath(); g.arc(38, 32, 6, 0, 7); g.fill(); g.fillStyle = '#c4262e'; g.beginPath(); g.arc(38, 32, 2.2, 0, 7); g.fill();
    },
  },
  {
    id: 'ticket', name: 'Admit one', aspect: 2.0,
    draw(g) {
      g.fillStyle = MUSTARD;
      g.beginPath(); g.moveTo(0, 15); g.lineTo(200, 15); g.lineTo(200, 40); g.arc(200, 50, 10, -Math.PI / 2, Math.PI / 2, true); g.lineTo(200, 85); g.lineTo(0, 85); g.lineTo(0, 60); g.arc(0, 50, 10, Math.PI / 2, -Math.PI / 2, true); g.closePath(); g.fill();
      g.strokeStyle = BURGUNDY; g.setLineDash([4, 4]); g.lineWidth = 2; g.strokeRect(14, 23, 172, 54); g.setLineDash([]);
      g.fillStyle = BURGUNDY; g.font = `800 25px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ADMIT ONE', 100, 46);
      g.font = `600 11px ${SANS}`; g.fillText('Nº 0077 · NO RE-ENTRY', 100, 67);
    },
  },
  {
    id: 'matchbook', name: 'Matchbook', aspect: 0.7,
    draw(g) {
      g.fillStyle = BURGUNDY; g.beginPath(); g.roundRect(4, 4, 62, 92, 5); g.fill();
      g.fillStyle = '#4a1117'; g.fillRect(4, 74, 62, 6);
      g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `italic 600 12px ${SERIF}`; g.fillText('good things', 35, 30); g.fillText('are coming', 35, 45);
      starPath(g, 35, 62, 6); g.fillStyle = BRASS; g.fill();
    },
  },
  {
    id: 'memories', name: 'Memories', aspect: 3.4,
    draw(g) {   // ransom-note letters, each cut from a different scrap
      const word = 'MEMORIES', r = rng(9);
      const papers = ['#f6efe2', '#111111', '#c4262e', '#f2c230', '#ffffff', '#6e1d24', '#e7a4a4', '#5d7fa3'];
      const fontsList = [`800 46px ${SANS}`, `italic 700 50px ${SERIF}`, `700 44px ${TYPE}`, `800 52px ${SERIF}`];
      [...word].forEach((ch, i) => {
        const x = 22 + i * 41, y = 50 + (r() - 0.5) * 14, rot = (r() - 0.5) * 0.35, bg = papers[(i * 3) % papers.length];
        g.save(); g.translate(x, y); g.rotate(rot);
        g.fillStyle = bg; g.fillRect(-19, -27, 38, 54);
        const dark = ['#111111', '#c4262e', '#6e1d24', '#5d7fa3'].includes(bg);
        g.fillStyle = dark ? '#ffffff' : '#111111'; g.font = fontsList[i % fontsList.length]; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(ch, 0, 2);
        g.restore();
      });
    },
  },
];
