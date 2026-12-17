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
  {
    id: 'record-sleeve', name: 'Record sleeve', aspect: 1.2, accepts: 'photo', window: { x: 7, y: 7, w: 82, h: 70 },
    under(g) {
      // the record, half out of the sleeve
      shadow(g, 7, 3, 0.3);
      g.fillStyle = '#161211'; g.beginPath(); g.arc(72, 50, 46, 0, Math.PI * 2); g.fill();
      clearShadow(g);
      g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 0.4;
      for (let r = 14; r < 45; r += 1.6) { g.beginPath(); g.arc(72, 50, r, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.1)';
      g.beginPath(); g.moveTo(72, 50); g.arc(72, 50, 45, -0.9, -0.55); g.closePath(); g.fill();
      g.fillStyle = C.mustard; g.beginPath(); g.arc(72, 50, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#161211'; g.beginPath(); g.arc(72, 50, 1.4, 0, Math.PI * 2); g.fill();
      // the sleeve
      shadow(g, 6, 2, 0.35);
      g.fillStyle = C.cream; g.fillRect(0, 2, 96, 96);
      clearShadow(g);
    },
    over(g) {
      // ring wear and a worn edge
      g.strokeStyle = 'rgba(90,53,38,0.16)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(48, 50, 40, 0, Math.PI * 2); g.stroke();
      g.fillStyle = C.burgundy; g.fillRect(7, 80, 82, 11);
      g.fillStyle = C.cream; g.font = `italic 600 6.4px ${SERIF}`; g.fillText('Digibooth', 10, 88);
      g.font = `800 3px ${SANS}`; g.textAlign = 'right'; g.fillText('SIDE A  ·  33⅓ RPM', 86, 87.6); g.textAlign = 'left';
    },
  },
  {
    id: 'cassette', name: 'Cassette', aspect: 1.58, accepts: 'photo', window: { x: 16, y: 12, w: 126, h: 40, r: 1.5 },
    under(g) {
      shadow(g, 7, 3, 0.3);
      rr(g, 1, 1, 156, 98, 6, lgrad(g, 0, 0, 0, 100, [[0, '#3a2a24'], [1, '#221814']]));
      clearShadow(g);
      rr(g, 10, 7, 138, 60, 3, C.cream);             // the label
    },
    over(g) {
      // label stripes and writing
      g.fillStyle = C.burgundy; g.fillRect(10, 54, 138, 4); g.fillStyle = C.mustard; g.fillRect(10, 58, 138, 2.5);
      g.fillStyle = C.ink; g.font = `800 5px ${SANS}`; g.fillText('A', 13, 65.5);
      g.font = `italic 600 5px ${SERIF}`; g.fillText('mixtape for us', 22, 65.6);
      g.font = `800 3.4px ${SANS}`; g.textAlign = 'right'; g.fillText('C-60', 145, 65.4); g.textAlign = 'left';
      // the reel window
      rr(g, 44, 70, 70, 18, 9, '#1a1210');
      rr(g, 52, 73, 54, 12, 6, 'rgba(255,255,255,0.12)');
      for (const x of [60, 98]) {
        g.fillStyle = '#efe4cf'; g.beginPath(); g.arc(x, 79, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1a1210';
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.fillRect(x + Math.cos(a) * 3 - 0.6, 79 + Math.sin(a) * 3 - 0.6, 1.2, 1.2); }
      }
      g.fillStyle = '#5b3a2e'; g.fillRect(65, 76, 28, 6);
      // the bottom ramp, holes and screws
      g.fillStyle = '#2d201b';
      g.beginPath(); g.moveTo(34, 99); g.lineTo(40, 90); g.lineTo(118, 90); g.lineTo(124, 99); g.fill();
      for (const x of [52, 79, 106]) { g.fillStyle = '#120c0a'; g.beginPath(); g.arc(x, 95, 1.6, 0, Math.PI * 2); g.fill(); }
      for (const [x, y] of [[5, 5], [153, 5], [5, 95], [153, 95]]) {
        g.fillStyle = '#9a8a7a'; g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#4a3a30'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + 1, y); g.stroke();
      }
    },
  },
  {
    id: 'cd-case', name: 'CD case', aspect: 1.14, accepts: 'photo', window: { x: 13, y: 4, w: 98, h: 92 },
    under(g) {
      shadow(g, 7, 3, 0.3);
      g.fillStyle = '#1d1918'; g.fillRect(0, 0, 114, 100);
      clearShadow(g);
    },
    over(g) {
      // the hinge with its ridges
      g.fillStyle = 'rgba(30,26,24,0.92)'; g.fillRect(0, 0, 11, 100);
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 0.5;
      for (let y = 6; y < 96; y += 3) { g.beginPath(); g.moveTo(3, y); g.lineTo(8, y); g.stroke(); }
      // the clear lid: an edge and two glares
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.8; g.strokeRect(11.4, 0.4, 102.2, 99.2);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath(); g.moveTo(40, 0); g.lineTo(70, 0); g.lineTo(28, 100); g.lineTo(-2, 100); g.closePath();
      g.save(); g.beginPath(); g.rect(11, 0, 103, 100); g.clip();
      g.beginPath(); g.moveTo(52, 0); g.lineTo(78, 0); g.lineTo(36, 100); g.lineTo(10, 100); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(90, 0); g.lineTo(98, 0); g.lineTo(56, 100); g.lineTo(48, 100); g.closePath(); g.fill();
      g.restore();
    },
  },
  {
    id: 'ticket', name: 'Ticket stub', aspect: 2.1, accepts: 'photo', window: { x: 8, y: 10, w: 118, h: 80 },
    under(g) {
      const T = () => {
        // a ticket with half-round notches where the stub tears off
        g.beginPath(); g.moveTo(0, 0); g.lineTo(131, 0); g.arc(136, 0, 5, Math.PI, 0, true); g.lineTo(210, 0);
        g.lineTo(210, 100); g.lineTo(141, 100); g.arc(136, 100, 5, 0, Math.PI, true); g.lineTo(0, 100); g.closePath();
      };
      shadow(g, 6, 3, 0.3); T(); g.fillStyle = C.mustard; g.fill(); clearShadow(g);
      g.save(); T(); g.clip();
      g.strokeStyle = 'rgba(110,29,36,0.35)'; g.lineWidth = 0.6; g.strokeRect(4, 4, 202, 92);
      g.restore();
    },
    over(g) {
      g.strokeStyle = C.ink; g.lineWidth = 0.8; g.strokeRect(8, 10, 118, 80);
      // perforation
      g.fillStyle = 'rgba(42,23,18,0.55)';
      for (let y = 4; y < 98; y += 4) { g.beginPath(); g.arc(136, y, 0.9, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = C.burgundy; g.textAlign = 'center';
      g.save(); g.translate(173, 50); g.rotate(-Math.PI / 2);
      g.font = `800 11px ${SANS}`; g.fillText('ADMIT ONE', 0, -6);
      g.font = `italic 600 6px ${SERIF}`; g.fillText('Digibooth · Row 4', 0, 4);
      g.font = `800 4px ${SANS}`; g.fillText('Nº 004213', 0, 13);
      g.restore(); g.textAlign = 'left';
    },
  },
  {
    id: 'photo-corners', name: 'Photo corners', aspect: 0.8, accepts: 'photo', window: { x: 4, y: 4, w: 72, h: 92 },
    under(g) {
      shadow(g, 5, 2, 0.28); g.fillStyle = '#fbf8f1'; g.fillRect(2, 2, 76, 96); clearShadow(g);
    },
    over(g) {
      // four scalloped paper corners holding the photo
      const corner = (x, y, sx, sy) => {
        g.save(); g.translate(x, y); g.scale(sx, sy);
        shadow(g, 2, 1, 0.3);
        g.beginPath(); g.moveTo(-2, -2); g.lineTo(18, -2);
        const n = 5; for (let i = 0; i < n; i++) {
          const ax = 18 - (i * 20) / n, ay = -2 + (i * 20) / n, bx = 18 - ((i + 1) * 20) / n, by = -2 + ((i + 1) * 20) / n;
          g.quadraticCurveTo((ax + bx) / 2 + 1.6, (ay + by) / 2 + 1.6, bx, by);
        }
        g.closePath(); g.fillStyle = C.burgundy; g.fill(); clearShadow(g);
        g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 0.4; g.stroke();
        g.restore();
      };
      corner(2, 2, 1, 1); corner(78, 2, -1, 1); corner(2, 98, 1, -1); corner(78, 98, -1, -1);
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

// Text, Retro Rock: a marquee title, cut-out ransom letters, a red rubber stamp, a handwritten mustard line.
const PAPERS = ['#f6ecd6', '#1a1412', '#6e1d24', '#d6a23a', '#ffffff', '#2f4a33', '#e9d3b0'];
const INKS = { '#f6ecd6': '#2a1712', '#1a1412': '#f6ecd6', '#6e1d24': '#f6ecd6', '#d6a23a': '#2a1712', '#ffffff': '#6e1d24', '#2f4a33': '#f6ecd6', '#e9d3b0': '#6e1d24' };
const RANSOM_FONTS = [`800 {s}px ${SANS}`, `700 {s}px ${SERIF}`, `italic 600 {s}px ${SERIF}`, `800 {s}px Georgia, serif`];
const ransomChip = (ch, i, line) => {
  const r = rng(ch.charCodeAt(0) * 31 + i * 7 + line * 101);
  return { paper: PAPERS[Math.floor(r() * PAPERS.length)], font: RANSOM_FONTS[Math.floor(r() * RANSOM_FONTS.length)],
    size: 78 + r() * 26, rot: (r() - 0.5) * 0.26, dy: (r() - 0.5) * 12 };
};
export const textStyles = [
  { id: 'marquee', name: 'Marquee', sample: 'Live tonight', font: `700 {s}px ${SERIF}`, color: C.cream, lineHeight: 1.05, pad: 14,
    stroke: { color: C.burgundy, width: 7 }, shadow: { color: C.ink, blur: 0, x: 6, y: 6 } },
  { id: 'ransom', name: 'Cut-out letters', sample: 'memories', font: `800 {s}px ${SANS}`,
    measure(g, lines) {
      let w = 0;
      lines.forEach((l, li) => {
        let lw = 0;
        [...l].forEach((ch, i) => { const c = ransomChip(ch, i, li); g.font = c.font.replace('{s}', c.size); lw += ch === ' ' ? 40 : g.measureText(ch).width + 30; });
        w = Math.max(w, lw);
      });
      return { w: w + 20, h: lines.length * 130 + 20 };
    },
    draw(g, lines) {
      lines.forEach((l, li) => {
        let x = 10;
        const cy = 75 + li * 130;
        [...l].forEach((ch, i) => {
          const c = ransomChip(ch, i, li);
          g.font = c.font.replace('{s}', c.size);
          if (ch === ' ') { x += 40; return; }
          const cw = g.measureText(ch).width + 30;
          g.save(); g.translate(x + cw / 2, cy + c.dy); g.rotate(c.rot);
          g.shadowColor = 'rgba(0,0,0,0.28)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
          g.fillStyle = c.paper; g.fillRect(-cw / 2 + 3, -c.size * 0.62, cw - 6, c.size * 1.24);
          g.shadowColor = 'transparent';
          g.fillStyle = INKS[c.paper]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 0, 4);
          g.restore();
          x += cw;
        });
      });
    } },
  { id: 'stamp', name: 'Rubber stamp', sample: 'Backstage', font: `800 {s}px ${SANS}`, color: 'rgba(178,34,34,0.9)', upper: true, spacing: 6, pad: 30,
    back: { color: 'rgba(0,0,0,0)', r: 10, inset: 6, stroke: { color: 'rgba(178,34,34,0.9)', width: 8 } } },
  { id: 'hand', name: 'Handwritten', sample: 'best night ever', font: `italic 600 {s}px ${SERIF}`, color: C.mustard, lineHeight: 1.1, pad: 12,
    stroke: { color: C.ink, width: 5 }, shadow: { color: 'rgba(0,0,0,0.35)', blur: 4, y: 3 } },
];

export const templates = [
  {
    id: 'gig-night', name: 'Gig night', background: 'zebra-studs',
    items: [
      { kind: 'text', id: 'marquee', text: 'Live tonight', x: 0.5, y: 0.08, w: 0.82, rot: -0.03 },
      { kind: 'holder', id: 'tv-cream', x: 0.48, y: 0.32, w: 0.76, rot: 0.03 },
      { kind: 'text', id: 'ransom', text: 'the band', x: 0.5, y: 0.53, w: 0.64, rot: -0.04 },
      { kind: 'holder', id: 'ticket', x: 0.5, y: 0.7, w: 0.78, rot: 0.04 },
      { kind: 'text', id: 'stamp', text: 'Backstage', x: 0.76, y: 0.84, w: 0.38, rot: -0.14 },
      { kind: 'text', id: 'hand', text: 'best night ever', x: 0.34, y: 0.93, w: 0.52, rot: -0.05 },
      { kind: 'sticker', id: 'star', x: 0.12, y: 0.2, w: 0.12, rot: 0.3 },
    ],
  },
  {
    id: 'mixtape', name: 'Mixtape', background: 'velvet-stripe',
    items: [
      { kind: 'holder', id: 'record-sleeve', x: 0.4, y: 0.155, w: 0.62, rot: -0.05 },
      { kind: 'holder', id: 'cassette', x: 0.56, y: 0.42, w: 0.6, rot: 0.06 },
      { kind: 'holder', id: 'cd-case', x: 0.28, y: 0.645, w: 0.42, rot: -0.07 },
      { kind: 'holder', id: 'photo-corners', x: 0.76, y: 0.645, w: 0.32, rot: 0.08 },
      { kind: 'holder', id: 'ticket', x: 0.48, y: 0.875, w: 0.72, rot: -0.03 },
      { kind: 'sticker', id: 'red-lips', x: 0.86, y: 0.26, w: 0.18, rot: 0.2 },
      { kind: 'sticker', id: 'gingham-bow', x: 0.13, y: 0.4, w: 0.18, rot: -0.2 },
      { kind: 'sticker', id: 'star', x: 0.9, y: 0.8, w: 0.12, rot: 0.3 },
    ],
  },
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
