// Retro Rock collage kit: photo textures, TVs, players and frames (collage/pieces.js), plus drawn checkerboard,
// harlequin and a spinning record; polaroids, a film strip,
// a jeans back pocket and a clipboard with lace-edged paper. Everything is invented. See js/collage/render.js.

import { rng, speckle, shadow, clearShadow, vgrad, lgrad, rr } from '../../js/collage/paint.js';
import { imageBackgrounds, imageHolders, imageStickers } from './collage/pieces.js';

const SERIF = "'Fraunces', Georgia, serif";
const SANS = "'Archivo', system-ui, sans-serif";
const C = { cream: '#f6ecd6', brown: '#5a3526', burgundy: '#6e1d24', mustard: '#d6a23a', ink: '#2a1712' };
export const fonts = ['700 40px "Fraunces"', 'italic 600 40px "Fraunces"', '800 40px "Archivo"'];

function leopardSpots(g, W, H, base, seed, scale = 1) {
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const r = rng(seed), n = Math.round((W * H) / (4200 * scale * scale));
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, s = (10 + r() * 12) * scale, a = r() * Math.PI;
    g.fillStyle = '#3b2414';
    g.beginPath();
    for (let k = 0; k < 5; k++) {
      const t = a + (k / 5) * Math.PI * 2;
      g.ellipse(x + Math.cos(t) * s, y + Math.sin(t) * s * 0.8, s * 0.38, s * 0.24, t, 0, Math.PI * 2);
    }
    g.fill();
    g.fillStyle = '#a86a2b'; g.beginPath(); g.ellipse(x, y, s * 0.5, s * 0.4, a, 0, Math.PI * 2); g.fill();
  }
}

// ---- backgrounds ------------------------------------------------------------------------------------------------
const drawnBackgrounds = [
  {
    id: 'checker', name: 'Checkerboard',
    draw(g, W, H) {
      const T = W / 8;
      for (let y = 0, j = 0; y < H; y += T, j++) for (let x = 0, i = 0; x < W; x += T, i++) {
        g.fillStyle = (i + j) % 2 ? C.brown : C.cream; g.fillRect(x, y, T + 1, T + 1);
      }
      speckle(g, W, H, Math.round((W * H) / 500), ['rgba(42,23,18,0.08)', 'rgba(255,255,255,0.08)'], [0.6, 1.6], 5);
    },
  },
  {
    id: 'harlequin', name: 'Harlequin',
    draw(g, W, H) {
      g.fillStyle = C.burgundy; g.fillRect(0, 0, W, H);
      const dw = W / 5, dh = dw * 1.5;
      for (let y = -dh, j = 0; y < H + dh; y += dh / 2, j++) for (let x = -dw + (j % 2) * (dw / 2), i = 0; x < W + dw; x += dw, i++) {
        g.fillStyle = j % 2 ? C.mustard : '#8c2a2f';
        g.beginPath(); g.moveTo(x, y + dh / 2); g.lineTo(x + dw / 2, y); g.lineTo(x + dw, y + dh / 2); g.lineTo(x + dw / 2, y + dh); g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(42,23,18,0.35)'; g.lineWidth = 2;
      for (let k = -H; k < W + H; k += dw) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H / 1.5, H); g.moveTo(k, 0); g.lineTo(k - H / 1.5, H); g.stroke(); }
    },
  },

  {
    id: 'vinyl', name: 'Vinyl',
    draw(g, W, H) {
      g.fillStyle = '#2b1a14'; g.fillRect(0, 0, W, H);
      speckle(g, W, H, Math.round((W * H) / 300), ['rgba(255,240,220,0.05)', 'rgba(0,0,0,0.25)'], [0.6, 2], 3);
      const R = W * 0.62, cx = W * 0.62, cy = H * 0.5;
      g.fillStyle = '#0d0b0b'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1.2;
      for (let r = R * 0.38; r < R * 0.98; r += 5) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
      const sheen = g.createConicGradient(0.6, cx, cy);
      sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.08, 'rgba(255,255,255,0.14)'); sheen.addColorStop(0.16, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(0.58, 'rgba(255,255,255,0.12)'); sheen.addColorStop(0.66, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sheen; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.fillStyle = C.burgundy; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = C.cream; g.font = `italic 600 ${R * 0.07}px ${SERIF}`; g.textAlign = 'center';
      g.fillText('Side A', cx, cy - R * 0.12); g.font = `800 ${R * 0.045}px ${SANS}`; g.fillText('MEMORIES · 33⅓', cx, cy + R * 0.16);
      g.fillStyle = '#d8d0c4'; g.beginPath(); g.arc(cx, cy, R * 0.025, 0, Math.PI * 2); g.fill();
      g.textAlign = 'start';
    },
  },
];

// ---- holders (box: 100 units tall, 100 × aspect wide) --------------------------------------------------------------
const drawnHolders = [
  {
    id: 'polaroid', name: 'Polaroid', aspect: 0.84, accepts: 'photo', window: { x: 6, y: 6, w: 72, h: 72 },
    under(g) {
      shadow(g, 7, 3, 0.3);
      g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 84, 100);
      clearShadow(g);
      g.fillStyle = '#2a2420'; g.fillRect(6, 6, 72, 72);
    },
    over(g) {
      g.fillStyle = 'rgba(255,240,210,0.12)'; g.fillRect(6, 6, 72, 72);
    },
  },
  {
    id: 'film', name: 'Film strip', aspect: 0.42, accepts: 'strip', window: { x: 8, y: 3, w: 26, h: 94 },
    under(g) {
      shadow(g, 6, 3, 0.3);
      g.fillStyle = '#1a1412'; g.fillRect(0, 0, 42, 100);
      clearShadow(g);
      g.fillStyle = '#e8dcc4';
      for (let y = 2; y < 98; y += 5.2) { rr(g, 2, y, 3.4, 2.8, 0.6, '#e8dcc4'); rr(g, 36.6, y, 3.4, 2.8, 0.6, '#e8dcc4'); }
    },
    over(g) {
      g.fillStyle = C.mustard; g.font = `800 2.6px ${SANS}`;
      g.save(); g.translate(36, 60); g.rotate(-Math.PI / 2); g.fillText('DIGIBOOTH 400  ▸ 12A  ▸ 13', 0, 0); g.restore();
    },
  },
  {
    id: 'pocket', name: 'Jeans pocket', aspect: 0.8, accepts: 'strip', window: { x: 25, y: 0, w: 30, h: 82 },
    under(g) {
      shadow(g, 6, 3, 0.25);
      g.fillStyle = '#3d5f8c'; g.fillRect(0, 30, 80, 70);
      clearShadow(g);
    },
    over(g) {
      // the pocket front, in denim with stitching and a rivet
      const P = () => { g.beginPath(); g.moveTo(6, 36); g.lineTo(74, 36); g.lineTo(72, 80); g.lineTo(40, 98); g.lineTo(8, 80); g.closePath(); };
      shadow(g, 5, -1.5, 0.35);
      P(); g.fillStyle = lgrad(g, 0, 36, 80, 98, [[0, '#4d74a6'], [1, '#33527c']]); g.fill();
      clearShadow(g);
      g.save(); P(); g.clip();
      g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 0.5;
      for (let k = -100; k < 100; k += 1.4) { g.beginPath(); g.moveTo(k, 30); g.lineTo(k + 70, 100); g.stroke(); }
      g.restore();
      g.strokeStyle = C.mustard; g.lineWidth = 0.7; g.setLineDash([1.6, 1.1]);
      g.beginPath(); g.moveTo(9, 39); g.lineTo(71, 39); g.stroke();
      g.beginPath(); g.moveTo(10, 42); g.lineTo(70, 42); g.lineTo(68.5, 78); g.lineTo(40, 94); g.lineTo(11.5, 78); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(16, 60); g.quadraticCurveTo(40, 50, 64, 60); g.moveTo(16, 64); g.quadraticCurveTo(40, 54, 64, 64); g.stroke();
      g.setLineDash([]);
      for (const x of [9, 71]) { g.fillStyle = '#c99a4a'; g.beginPath(); g.arc(x, 39, 1.8, 0, Math.PI * 2); g.fill(); }
      rr(g, 58, 70, 10, 5, 1, C.burgundy);
    },
  },
  {
    id: 'clipboard', name: 'Clipboard', aspect: 0.74, accepts: 'photo', window: { x: 14, y: 24, w: 46, h: 46 },
    under(g) {
      shadow(g, 7, 3, 0.3);
      rr(g, 0, 4, 74, 96, 4, lgrad(g, 0, 0, 74, 100, [[0, '#8a5a36'], [1, '#6a4126']]));
      clearShadow(g);
      // lace-edged paper
      const x0 = 7, y0 = 14, w = 60, h = 82;
      g.fillStyle = '#fffaf0';
      g.beginPath();
      g.moveTo(x0, y0);
      for (let x = x0; x < x0 + w; x += 4) g.arc(x + 2, y0, 2, Math.PI, 0);
      for (let y = y0; y < y0 + h; y += 4) g.arc(x0 + w, y + 2, 2, -Math.PI / 2, Math.PI / 2);
      for (let x = x0 + w; x > x0; x -= 4) g.arc(x - 2, y0 + h, 2, 0, Math.PI);
      for (let y = y0 + h; y > y0; y -= 4) g.arc(x0, y - 2, 2, Math.PI / 2, -Math.PI / 2);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(110,29,36,0.25)';
      for (let x = x0 + 2; x < x0 + w; x += 4) for (const y of [y0 + 2.2, y0 + h - 2.2]) { g.beginPath(); g.arc(x, y, 0.6, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#2a2420'; g.fillRect(14, 24, 46, 46);
      g.fillStyle = C.ink; g.font = `italic 600 5.5px ${SERIF}`; g.fillText('Setlist / memories', 14, 79);
      g.strokeStyle = 'rgba(42,23,18,0.25)'; g.lineWidth = 0.4;
      for (let y = 83; y < 93; y += 3.5) { g.beginPath(); g.moveTo(14, y); g.lineTo(60, y); g.stroke(); }
    },
    over(g) {
      shadow(g, 3, 1.5, 0.35);
      rr(g, 22, 0, 30, 12, 3, lgrad(g, 0, 0, 0, 12, [[0, '#f2f2f2'], [0.5, '#9aa0a8'], [1, '#d6d9de']]));
      clearShadow(g);
      rr(g, 31, 2.5, 12, 3, 1.5, '#5f6670');
    },
  },
];

// ---- extra stickers ---------------------------------------------------------------------------------------------------
const drawnStickers = [
  {
    id: 'gingham-star', name: 'Gingham star', aspect: 1,
    draw(g) {
      const star = () => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 46, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(50 + Math.cos(a) * r, 52 + Math.sin(a) * r); } g.closePath(); };
      star(); g.fillStyle = '#fff4ea'; g.fill();
      g.save(); star(); g.clip();
      g.fillStyle = 'rgba(200,40,50,0.45)';
      for (let k = 0; k < 100; k += 10) { g.fillRect(k, 0, 5, 100); g.fillRect(0, k, 100, 5); }
      g.restore();
      star(); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke();
    },
  },
  {
    id: 'bow', name: 'Velvet bow', aspect: 1.4,
    draw(g) {
      g.fillStyle = lgrad(g, 0, 0, 0, 100, [[0, '#a3303a'], [1, C.burgundy]]);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(70, 46); g.bezierCurveTo(70 + s * 30, 10, 70 + s * 66, 18, 70 + s * 58, 50); g.bezierCurveTo(70 + s * 54, 78, 70 + s * 28, 62, 70, 52); g.fill(); }
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(66 + s * 2, 52); g.lineTo(70 + s * 26, 96); g.lineTo(70 + s * 14, 92); g.lineTo(70 + s * 2, 60); g.fill(); }
      g.fillStyle = '#8c2a2f'; rr(g, 61, 40, 18, 20, 6, '#8c2a2f');
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(38, 30, 9, 4, -0.5, 0, Math.PI * 2); g.fill();
    },
  },
  {
    id: 'safety-pin', name: 'Safety pin', aspect: 2.6,
    draw(g) {
      g.strokeStyle = lgrad(g, 0, 30, 0, 70, [[0, '#ffffff'], [0.5, '#8e939c'], [1, '#d7dadf']]);
      g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(40, 40); g.lineTo(230, 40); g.moveTo(40, 62); g.lineTo(210, 62); g.stroke();
      g.beginPath(); g.arc(30, 51, 13, Math.PI / 2, (3 * Math.PI) / 2); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.arc(30, 51, 6, 0, Math.PI * 2); g.stroke();
      g.fillStyle = lgrad(g, 0, 28, 0, 72, [[0, '#f0f0f0'], [1, '#7d828b']]); rr(g, 206, 28, 46, 44, 8); g.fill();
    },
  },
  {
    id: 'cherries', name: 'Cherries', aspect: 1,
    draw(g) {
      g.strokeStyle = '#4c6b2a'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(30, 66); g.quadraticCurveTo(40, 26, 64, 10); g.moveTo(70, 70); g.quadraticCurveTo(66, 30, 64, 10); g.stroke();
      g.fillStyle = '#5f8a2e'; g.beginPath(); g.ellipse(76, 16, 14, 6, -0.4, 0, Math.PI * 2); g.fill();
      for (const [x, y] of [[30, 74], [70, 78]]) {
        g.fillStyle = lgrad(g, x - 18, y - 18, x + 18, y + 18, [[0, '#e2394a'], [1, '#7c0f1c']]);
        g.beginPath(); g.arc(x, y, 19, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(x - 7, y - 7, 5, 3, -0.6, 0, Math.PI * 2); g.fill();
      }
    },
  },
  {
    id: 'cards', name: 'Playing cards', aspect: 1.1,
    draw(g) {
      const card = (x, y, a, suit, color) => {
        g.save(); g.translate(x, y); g.rotate(a);
        shadow(g, 4, 2, 0.25); rr(g, -22, -32, 44, 64, 4, '#fffdf7'); clearShadow(g);
        g.strokeStyle = '#d8cfbf'; g.lineWidth = 1; g.stroke();
        g.fillStyle = color; g.font = `700 13px ${SERIF}`; g.fillText('A', -18, -18);
        g.font = `30px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(suit, 0, 4);
        g.restore();
      };
      card(40, 52, -0.25, '♠', '#1a1412'); card(70, 50, 0.22, '♥', '#b3262f');
    },
  },
  {
    id: 'dice', name: 'Dice', aspect: 1.3,
    draw(g) {
      const die = (x, y, a, n) => {
        g.save(); g.translate(x, y); g.rotate(a);
        shadow(g, 4, 2, 0.3); rr(g, -24, -24, 48, 48, 9, '#fffdf7'); clearShadow(g);
        g.fillStyle = '#b3262f';
        const P = { 1: [[0, 0]], 3: [[-12, -12], [0, 0], [12, 12]], 5: [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]], 6: [[-12, -13], [12, -13], [-12, 0], [12, 0], [-12, 13], [12, 13]] }[n];
        P.forEach(([px, py]) => { g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill(); });
        g.restore();
      };
      die(42, 54, -0.3, 5); die(90, 48, 0.25, 3);
    },
  },
  {
    id: 'clock', name: 'Alarm clock', aspect: 0.9,
    draw(g) {
      g.fillStyle = '#c99a4a';
      for (const s of [-1, 1]) { g.beginPath(); g.arc(45 + s * 24, 18, 11, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = '#8c6a2e'; g.lineWidth = 4; g.beginPath(); g.moveTo(24, 92); g.lineTo(30, 80); g.moveTo(66, 92); g.lineTo(60, 80); g.stroke();
      g.fillStyle = '#b3262f'; g.beginPath(); g.arc(45, 54, 36, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fbf6e9'; g.beginPath(); g.arc(45, 54, 29, 0, Math.PI * 2); g.fill();
      g.strokeStyle = C.ink; g.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = 1.6; g.beginPath(); g.moveTo(45 + Math.cos(a) * 24, 54 + Math.sin(a) * 24); g.lineTo(45 + Math.cos(a) * 27, 54 + Math.sin(a) * 27); g.stroke(); }
      g.lineWidth = 3; g.beginPath(); g.moveTo(45, 54); g.lineTo(45, 36); g.moveTo(45, 54); g.lineTo(58, 60); g.stroke();
    },
  },
  {
    id: 'earbuds', name: 'Earbuds', aspect: 1.2,
    draw(g) {
      g.strokeStyle = '#f4f4f4'; g.lineWidth = 3.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(36, 34); g.bezierCurveTo(30, 70, 60, 70, 60, 96); g.moveTo(84, 34); g.bezierCurveTo(90, 70, 60, 70, 60, 96); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.stroke();
      for (const x of [36, 84]) {
        g.fillStyle = lgrad(g, x - 14, 6, x + 14, 36, [[0, '#ffffff'], [1, '#cfd3da']]);
        g.beginPath(); g.arc(x, 22, 14, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#8e939c'; g.beginPath(); g.arc(x, 22, 6, 0, Math.PI * 2); g.fill();
      }
    },
  },
];

// ---- templates (9:16 page; x, y centre and w are fractions of the page) ----------------------------------------------
// Photo pieces (from the owner's pictures) come first in each drawer.
export const backgrounds = [...imageBackgrounds, ...drawnBackgrounds];
export const holders = [...imageHolders, ...drawnHolders];
export const stickers = [...imageStickers, ...drawnStickers];

export const templates = [
  {
    id: 'rock-den', name: 'Rock den', background: 'burgundy-leopard',
    items: [
      { kind: 'holder', id: 'tv-wood', x: 0.4, y: 0.17, w: 0.7, rot: -0.04 },
      { kind: 'holder', id: 'oval-frame', x: 0.76, y: 0.46, w: 0.38, rot: 0.08 },
      { kind: 'holder', id: 'red-player', x: 0.27, y: 0.52, w: 0.36, rot: -0.07 },
      { kind: 'holder', id: 'kunst-polaroid', x: 0.62, y: 0.79, w: 0.44, rot: 0.06 },
      { kind: 'sticker', id: 'leopard-lily', x: 0.85, y: 0.18, w: 0.24, rot: 0.2 },
      { kind: 'sticker', id: 'cinema-ticket', x: 0.24, y: 0.79, w: 0.32, rot: -0.25 },
      { kind: 'sticker', id: 'red-lips', x: 0.18, y: 0.94, w: 0.2, rot: 0.1 },
      { kind: 'sticker', id: 'gingham-bow', x: 0.9, y: 0.93, w: 0.18, rot: -0.1 },
      { kind: 'sticker', id: 'disco-ball', x: 0.1, y: 0.33, w: 0.16, rot: 0 },
    ],
  },
  {
    id: 'checkerboard', name: 'Checkerboard', background: 'checker',
    items: [
      { kind: 'holder', id: 'polaroid', x: 0.3, y: 0.2, w: 0.46, rot: -0.1 },
      { kind: 'holder', id: 'polaroid', x: 0.7, y: 0.3, w: 0.46, rot: 0.08 },
      { kind: 'holder', id: 'film', x: 0.27, y: 0.66, w: 0.3, rot: 0.05 },
      { kind: 'holder', id: 'polaroid', x: 0.68, y: 0.7, w: 0.46, rot: -0.06 },
      { kind: 'sticker', id: 'memories', x: 0.5, y: 0.46, w: 0.62, rot: -0.04 },
      { kind: 'sticker', id: 'cherries', x: 0.86, y: 0.1, w: 0.16, rot: 0.2 },
      { kind: 'sticker', id: 'eight-ball', x: 0.14, y: 0.42, w: 0.14, rot: 0 },
      { kind: 'sticker', id: 'lips', x: 0.86, y: 0.9, w: 0.16, rot: -0.2 },
    ],
  },
  {
    id: 'clipboard', name: 'Clipboard', background: 'burgundy-leopard',
    items: [
      { kind: 'holder', id: 'clipboard', x: 0.38, y: 0.3, w: 0.66, rot: -0.05 },
      { kind: 'holder', id: 'pocket', x: 0.66, y: 0.72, w: 0.56, rot: 0.06 },
      { kind: 'holder', id: 'polaroid', x: 0.24, y: 0.74, w: 0.36, rot: -0.14 },
      { kind: 'sticker', id: 'bow', x: 0.78, y: 0.1, w: 0.24, rot: 0.15 },
      { kind: 'sticker', id: 'ticket', x: 0.8, y: 0.46, w: 0.32, rot: 0.3 },
      { kind: 'sticker', id: 'safety-pin', x: 0.3, y: 0.56, w: 0.3, rot: -0.4 },
      { kind: 'sticker', id: 'gingham-star', x: 0.12, y: 0.9, w: 0.14, rot: 0.1 },
    ],
  },
];
