// Minimal Editorial collage kit: warm paper, concrete and cowhide; pinned cards, a dossier clipboard, a booth slot
// ("photos delivered here") and a contact sheet. Restrained: one burgundy accent. See js/collage/render.js.

import { rng, speckle, shadow, clearShadow, vgrad, lgrad, rr } from '../../js/collage/paint.js';
import { imageBackgrounds, imageHolders, imageStickers } from './collage/pieces.js';

const SERIF = "'Bodoni Moda', Georgia, serif";
const SANS = "'Archivo', system-ui, sans-serif";
const BURGUNDY = '#7a2e35';
export const fonts = ['italic 500 40px "Bodoni Moda"', '500 40px "Bodoni Moda"', '600 40px "Archivo"', '400 40px "Pinyon Script"'];

// ---- backgrounds ------------------------------------------------------------------------------------------------
const drawnBackgrounds = [
  {
    id: 'paper', name: 'Warm paper',
    draw(g, W, H) {
      g.fillStyle = '#f5f1e8'; g.fillRect(0, 0, W, H);
      const r = rng(2);
      g.strokeStyle = 'rgba(120,100,70,0.07)'; g.lineWidth = 1;
      for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = r() * Math.PI, l = 4 + r() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      speckle(g, W, H, Math.round((W * H) / 700), ['rgba(90,80,60,0.07)'], [0.5, 1.3], 4);
      const v = g.createRadialGradient(W / 2, H / 2, W * 0.4, W / 2, H / 2, H * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,70,40,0.1)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    },
  },
  {
    id: 'concrete', name: 'Concrete',
    draw(g, W, H) {
      g.fillStyle = '#c9c7c1'; g.fillRect(0, 0, W, H);
      speckle(g, W, H, Math.round((W * H) / 90), ['rgba(255,255,255,0.18)', 'rgba(60,58,54,0.14)', 'rgba(120,118,112,0.2)'], [0.4, 1.6], 6);
      const r = rng(11);
      for (let i = 0; i < 26; i++) {
        const x = r() * W, y = r() * H, s = 60 + r() * 220;
        const c = g.createRadialGradient(x, y, 0, x, y, s);
        c.addColorStop(0, r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(70,68,62,0.06)'); c.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = c; g.fillRect(x - s, y - s, s * 2, s * 2);
      }
      g.fillStyle = 'rgba(80,78,72,0.35)';
      for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 3, 0, Math.PI * 2); g.fill(); }
    },
  },
  {
    id: 'cowhide', name: 'Cowhide',
    draw(g, W, H) {
      g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, W, H);
      const r = rng(17);
      g.fillStyle = '#1c1b1a';
      for (let i = 0; i < Math.round((W * H) / 60000); i++) {
        const cx = r() * W, cy = r() * H, s = 50 + r() * 120, n = 9;
        g.beginPath();
        for (let k = 0; k <= n; k++) {
          const a = (k / n) * Math.PI * 2, rad = s * (0.6 + r() * 0.5);
          const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 0.8;
          k ? g.quadraticCurveTo(cx + Math.cos(a - 0.35) * rad * 1.15, cy + Math.sin(a - 0.35) * rad * 0.9, x, y) : g.moveTo(x, y);
        }
        g.closePath(); g.fill();
      }
      speckle(g, W, H, Math.round((W * H) / 600), ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.08)'], [0.5, 1.4], 2);
    },
  },
  {
    id: 'burgundy', name: 'Burgundy board',
    draw(g, W, H) {
      g.fillStyle = vgrad(g, 0, H, [[0, '#82343c'], [1, '#5f2129']]); g.fillRect(0, 0, W, H);
      speckle(g, W, H, Math.round((W * H) / 200), ['rgba(255,255,255,0.04)', 'rgba(0,0,0,0.08)'], [0.5, 1.4], 8);
    },
  },
];

// ---- holders (box: 100 units tall, 100 × aspect wide) --------------------------------------------------------------
const pin = (g, x, y) => {
  shadow(g, 2, 1.5, 0.35);
  g.fillStyle = lgrad(g, x - 3, y - 3, x + 3, y + 3, [[0, '#b2474f'], [1, '#5a1c22']]);
  g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
  clearShadow(g);
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(x - 1, y - 1, 0.9, 0, Math.PI * 2); g.fill();
};

const drawnHolders = [
  {
    id: 'pinned-card', name: 'Pinned card', aspect: 0.78, accepts: 'photo', window: { x: 5, y: 9, w: 68, h: 74 },
    under(g) {
      shadow(g, 6, 3, 0.18);
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 2, 78, 98);
      clearShadow(g);
      g.fillStyle = '#e6e3dc'; g.fillRect(5, 9, 68, 74);
      g.fillStyle = '#111'; g.font = `italic 500 5px ${SERIF}`; g.fillText('Fig. —', 5, 92);
      g.fillStyle = '#66655f'; g.font = `600 2.8px ${SANS}`; g.fillText('DIGIBOOTH  ·  ISSUE 01', 46, 92);
    },
    over(g) { pin(g, 39, 5); },
  },
  {
    id: 'dossier', name: 'Dossier clipboard', aspect: 0.74, accepts: 'photo', window: { x: 11, y: 30, w: 52, h: 44 },
    under(g) {
      shadow(g, 7, 3, 0.25);
      rr(g, 0, 4, 74, 96, 3, lgrad(g, 0, 0, 74, 100, [[0, '#c3a57d'], [1, '#a98a62']]));
      clearShadow(g);
      g.fillStyle = '#fbfaf6'; g.fillRect(6, 12, 62, 84);
      g.fillStyle = '#111'; g.font = `600 3.2px ${SANS}`; g.fillText('DOSSIER  Nº 01', 11, 20);
      g.font = `italic 500 6px ${SERIF}`; g.fillText('The subject', 11, 27);
      g.fillStyle = '#e6e3dc'; g.fillRect(11, 30, 52, 44);
      g.fillStyle = '#66655f'; g.font = `600 2.6px ${SANS}`;
      ['NAME —', 'DATE —', 'LOCATION —  the booth'].forEach((t, i) => g.fillText(t, 11, 80 + i * 4.2));
      g.strokeStyle = '#cfcdc7'; g.lineWidth = 0.3;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(26, 80.6 + i * 4.2); g.lineTo(63, 80.6 + i * 4.2); g.stroke(); }
      g.fillStyle = BURGUNDY; g.font = `600 3px ${SANS}`; g.fillText('CONFIDENTIAL', 44, 20);
    },
    over(g) {
      shadow(g, 3, 1.5, 0.3);
      rr(g, 24, 0, 26, 10, 2, '#1c1b1a');
      clearShadow(g);
      g.strokeStyle = '#1c1b1a'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(28, 9); g.quadraticCurveTo(37, 17, 46, 9); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(26, 1.5, 22, 1.2);
    },
  },
  {
    id: 'booth-slot', name: 'Booth slot', aspect: 0.62, accepts: 'strip', window: { x: 16, y: 22, w: 30, h: 76 },
    under(g) {
      shadow(g, 6, 3, 0.22);
      rr(g, 0, 0, 62, 100, 2, lgrad(g, 0, 0, 62, 0, [[0, '#e4e2dd'], [0.5, '#f7f6f2'], [1, '#d9d6cf']]));
      clearShadow(g);
      g.fillStyle = '#111'; g.font = `italic 500 4.6px ${SERIF}`; g.textAlign = 'center';
      g.fillText('photos delivered here', 31, 9);
      g.font = `600 2.4px ${SANS}`; g.fillStyle = '#66655f'; g.fillText('PLEASE ALLOW 3 MINUTES', 31, 13.5);
      g.textAlign = 'start';
      rr(g, 12, 16, 38, 6, 1.5, '#161616');
      g.fillStyle = '#f1efe9'; g.fillRect(16, 22, 30, 76);
    },
    over(g) {
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(16, 22, 30, 3.5);
      rr(g, 12, 16, 38, 6, 1.5); g.strokeStyle = '#9b9890'; g.lineWidth = 0.6; g.stroke();
      g.fillStyle = BURGUNDY; g.beginPath(); g.arc(54, 19, 1.4, 0, Math.PI * 2); g.fill();
    },
  },
  {
    id: 'contact', name: 'Contact sheet', aspect: 1.3, accepts: 'photo', window: { x: 10, y: 12, w: 110, h: 74 },
    under(g) {
      shadow(g, 6, 3, 0.25);
      g.fillStyle = '#111'; g.fillRect(0, 0, 130, 100);
      clearShadow(g);
      for (let x = 4; x < 128; x += 7) { rr(g, x, 3, 4, 4, 0.6, '#efede7'); rr(g, x, 93, 4, 4, 0.6, '#efede7'); }
      g.fillStyle = '#b8a272'; g.font = `600 2.6px ${SANS}`;
      g.fillText('▸ 14A        DIGIBOOTH 400        ▸ 15', 12, 90.5);
    },
    over(g) {
      g.strokeStyle = BURGUNDY; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(65, 49, 58, 40, -0.03, 0, Math.PI * 2); g.stroke();
    },
  },
  {
    id: 'mat', name: 'Gallery mat', aspect: 0.8, accepts: 'photo', window: { x: 12, y: 12, w: 56, h: 64 },
    under(g) {
      shadow(g, 8, 4, 0.25);
      g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, 80, 100);
      clearShadow(g);
      g.fillStyle = '#fbfaf6'; g.fillRect(3, 3, 74, 94);
      g.fillStyle = '#e6e3dc'; g.fillRect(12, 12, 56, 64);
      g.fillStyle = '#111'; g.font = `italic 500 4.4px ${SERIF}`; g.textAlign = 'center';
      g.fillText('Untitled (Self-portrait)', 40, 86);
      g.textAlign = 'start';
    },
  },
  {
    id: 'binder-page', name: 'Ring-binder page', aspect: 0.8, accepts: 'photo', window: { x: 20, y: 10, w: 52, h: 56 },
    under(g) {
      shadow(g, 6, 2, 0.22);
      g.fillStyle = '#fbfaf6'; g.fillRect(4, 0, 76, 100);
      clearShadow(g);
      g.strokeStyle = 'rgba(122,46,53,0.35)'; g.lineWidth = 0.4;
      g.beginPath(); g.moveTo(16, 0); g.lineTo(16, 100); g.stroke();
      g.strokeStyle = 'rgba(40,40,40,0.12)';
      for (let y = 74; y < 96; y += 5) { g.beginPath(); g.moveTo(20, y); g.lineTo(74, y); g.stroke(); }
      g.fillStyle = '#eceae4';
      for (const y of [14, 50, 86]) { g.beginPath(); g.arc(10, y, 2.4, 0, Math.PI * 2); g.fill(); }
    },
    over(g) {
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.3; g.strokeRect(20, 10, 52, 56);
      g.fillStyle = '#1e1e1e'; g.font = `italic 500 4.6px ${SERIF}`; g.fillText('Plate iii.', 20, 72);
      g.font = `600 2.4px ${SANS}`; g.fillStyle = '#777'; g.textAlign = 'right'; g.fillText('DIGIBOOTH · ARCHIVE', 72, 72); g.textAlign = 'left';
      // the rings
      for (const y of [14, 50, 86]) {
        g.fillStyle = '#cfd1d4'; g.strokeStyle = '#8d9095'; g.lineWidth = 0.6;
        g.beginPath(); g.ellipse(6, y, 7, 2.6, 0, 0, Math.PI * 2); g.lineWidth = 1.8;
        g.strokeStyle = lgrad(g, 0, y - 3, 0, y + 3, [[0, '#f2f3f5'], [0.5, '#a5a8ad'], [1, '#6f7277']]); g.stroke();
        g.fillStyle = '#4a4a4a'; g.beginPath(); g.arc(10, y, 1.2, 0, Math.PI * 2); g.fill();
      }
    },
  },
  {
    id: 'magazine', name: 'Magazine spread', aspect: 1.42, accepts: 'photo', window: { x: 3, y: 3, w: 66, h: 94 },
    under(g) {
      shadow(g, 7, 3, 0.25);
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 142, 100);
      clearShadow(g);
    },
    over(g) {
      // the gutter
      g.fillStyle = lgrad(g, 64, 0, 80, 0, [[0, 'rgba(0,0,0,0)'], [0.45, 'rgba(0,0,0,0.18)'], [0.5, 'rgba(0,0,0,0.28)'], [0.55, 'rgba(0,0,0,0.1)'], [1, 'rgba(0,0,0,0)']]);
      g.fillRect(64, 0, 16, 100);
      // the right page
      g.fillStyle = '#1e1e1e';
      g.font = `600 2.6px ${SANS}`; g.fillText('DIGIBOOTH  ·  ISSUE 01', 80, 9);
      g.fillStyle = BURGUNDY; g.fillText('PORTRAITS', 122, 9);
      g.fillStyle = '#1e1e1e'; g.font = `italic 500 11px ${SERIF}`;
      g.fillText('The', 80, 26); g.fillText('portrait', 80, 37); g.fillText('issue.', 80, 48);
      g.font = `500 3px ${SERIF}`; g.fillStyle = '#444';
      g.fillText('Four frames, one curtain,', 80, 56); g.fillText('and the light of a booth.', 80, 60);
      g.fillStyle = 'rgba(30,30,30,0.18)';
      for (const col of [80, 111]) for (let y = 68; y < 92; y += 3) g.fillRect(col, y, y === 89 ? 16 : 27, 1);
      g.fillStyle = BURGUNDY; g.font = `500 6px ${SERIF}`; g.fillText('“', 80, 70.5);
      g.fillStyle = '#999'; g.font = `600 2.2px ${SANS}`; g.fillText('12', 136, 96);
      g.fillStyle = '#fff'; g.fillText('PHOTOGRAPHED AT THE BOOTH', 6, 94);
    },
  },
];

// ---- extra stickers ---------------------------------------------------------------------------------------------------
const drawnStickers = [
  {
    id: 'binder-clip', name: 'Binder clip', aspect: 1,
    draw(g) {
      g.strokeStyle = '#a6a8ad'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(32, 46); g.lineTo(24, 8); g.lineTo(42, 8); g.moveTo(68, 46); g.lineTo(76, 8); g.lineTo(58, 8); g.stroke();
      g.fillStyle = '#121212';
      g.beginPath(); g.moveTo(14, 44); g.lineTo(86, 44); g.lineTo(80, 94); g.lineTo(20, 94); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(18, 48, 64, 4);
    },
  },
  {
    id: 'typed-label', name: 'Typed label', aspect: 3.4,
    draw(g) {
      g.fillStyle = '#121212'; rr(g, 4, 22, 332, 56, 4, '#121212');
      g.fillStyle = '#f5f1e8'; g.font = `600 30px ${SANS}`; g.textBaseline = 'middle';
      g.fillText('A  PORTRAIT', 24, 51);
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(4, 22, 332, 6);
    },
  },
  {
    id: 'push-pin', name: 'Push pin', aspect: 0.7,
    draw(g) {
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(40, 90, 14, 4, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#9a9ca2'; g.lineWidth = 3; g.beginPath(); g.moveTo(35, 56); g.lineTo(38, 88); g.stroke();
      g.fillStyle = lgrad(g, 12, 6, 58, 56, [[0, '#b2474f'], [1, '#5a1c22']]);
      rr(g, 20, 34, 30, 22, 4); g.fill();
      g.beginPath(); g.ellipse(35, 22, 22, 18, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(27, 15, 6, 4, -0.5, 0, Math.PI * 2); g.fill();
    },
  },
  {
    id: 'handnote', name: 'Handwritten note', aspect: 1.5,
    draw(g) {
      shadow(g, 5, 2, 0.15); g.fillStyle = '#fbfaf6'; g.fillRect(6, 6, 138, 88); clearShadow(g);
      g.strokeStyle = 'rgba(122,46,53,0.25)'; g.lineWidth = 1;
      for (let y = 30; y < 90; y += 14) { g.beginPath(); g.moveTo(14, y); g.lineTo(136, y); g.stroke(); }
      g.fillStyle = '#1c1b1a'; g.font = `32px 'Pinyon Script', cursive`;
      g.fillText('remember', 18, 52); g.fillText('this day', 40, 80);
    },
  },
];

// ---- templates (9:16 page; x, y centre and w are fractions of the page) ----------------------------------------------
// Photo pieces (from the owner's pictures) come first in each drawer.
export const backgrounds = [...imageBackgrounds, ...drawnBackgrounds];
export const holders = [...imageHolders, ...drawnHolders];
export const stickers = [...imageStickers, ...drawnStickers];

// Text in the magazine's type: a Bodoni headline, spaced Archivo caps, a typed label, a script note.
export const textStyles = [
  { id: 'headline', name: 'Headline', sample: 'The portrait issue.', font: `italic 500 {s}px ${SERIF}`, color: '#1e1e1e', lineHeight: 1.05 },
  { id: 'caps', name: 'Caps', sample: 'Fig. 1 — Archive', font: `600 {s}px ${SANS}`, color: '#1e1e1e', upper: true, spacing: 18, pad: 10 },
  { id: 'label', name: 'Typed label', sample: 'A portrait', font: `600 {s}px ${SANS}`, color: '#f4f2ee', upper: true, spacing: 8, pad: 26,
    back: { color: '#141414', r: 6, inset: 8 }, shadow: { color: 'rgba(0,0,0,0.25)', blur: 10, y: 4 } },
  { id: 'script', name: 'Script', sample: 'with love', font: `400 {s}px 'Pinyon Script', cursive`, color: BURGUNDY, lineHeight: 1.1, pad: 20 },
  { id: 'red', name: 'Burgundy', sample: 'Nº 01', font: `500 {s}px ${SERIF}`, color: BURGUNDY },
];

export const templates = [
  {
    id: 'cover-story', name: 'Cover story', background: 'fluted-linen',
    items: [
      { kind: 'text', id: 'caps', text: 'Digibooth — Issue 01', x: 0.5, y: 0.06, w: 0.7, rot: 0 },
      { kind: 'text', id: 'headline', text: 'Cover story.', x: 0.5, y: 0.125, w: 0.7, rot: 0 },
      { kind: 'holder', id: 'ornate-frame', x: 0.48, y: 0.47, w: 0.62, rot: 0.02 },
      { kind: 'holder', id: 'print', x: 0.76, y: 0.8, w: 0.34, rot: 0.08 },
      { kind: 'text', id: 'label', text: 'Portrait Nº 4', x: 0.3, y: 0.76, w: 0.42, rot: -0.05 },
      { kind: 'text', id: 'script', text: 'with love', x: 0.3, y: 0.86, w: 0.4, rot: -0.08 },
    ],
  },
  {
    id: 'portrait-issue', name: 'Portrait issue', background: 'laid-paper',
    items: [
      { kind: 'holder', id: 'magazine', x: 0.5, y: 0.24, w: 0.94, rot: -0.02 },
      { kind: 'holder', id: 'binder-page', x: 0.32, y: 0.66, w: 0.5, rot: -0.04 },
      { kind: 'holder', id: 'print', x: 0.74, y: 0.7, w: 0.38, rot: 0.07 },
      { kind: 'sticker', id: 'stamp', x: 0.8, y: 0.9, w: 0.2, rot: -0.15 },
      { kind: 'sticker', id: 'fig', x: 0.74, y: 0.5, w: 0.22, rot: 0.03 },
      { kind: 'sticker', id: 'tape', x: 0.74, y: 0.56, w: 0.2, rot: -0.1 },
    ],
  },
  {
    id: 'still-life', name: 'Still life', background: 'laid-paper',
    items: [
      { kind: 'holder', id: 'ornate-frame', x: 0.3, y: 0.24, w: 0.46, rot: -0.03 },
      { kind: 'holder', id: 'typewriter', x: 0.72, y: 0.27, w: 0.48, rot: 0.04 },
      { kind: 'holder', id: 'chrome-dial', x: 0.68, y: 0.64, w: 0.5, rot: 0 },
      { kind: 'holder', id: 'lace-glove', x: 0.27, y: 0.72, w: 0.44, rot: -0.06 },
      { kind: 'sticker', id: 'heart-locket', x: 0.18, y: 0.5, w: 0.22, rot: -0.15 },
      { kind: 'sticker', id: 'ivory-lace', x: 0.95, y: 0.5, w: 0.08, rot: 0 },
      { kind: 'sticker', id: 'halftone-lips-1', x: 0.82, y: 0.92, w: 0.2, rot: 0.3 },
    ],
  },
  {
    id: 'pinned-grid', name: 'Pinned grid', background: 'paper',
    items: [
      { kind: 'holder', id: 'pinned-card', x: 0.29, y: 0.17, w: 0.4, rot: -0.02 },
      { kind: 'holder', id: 'pinned-card', x: 0.71, y: 0.19, w: 0.4, rot: 0.025 },
      { kind: 'holder', id: 'pinned-card', x: 0.29, y: 0.5, w: 0.4, rot: 0.02 },
      { kind: 'holder', id: 'pinned-card', x: 0.71, y: 0.52, w: 0.4, rot: -0.015 },
      { kind: 'sticker', id: 'typed-label', x: 0.38, y: 0.76, w: 0.5, rot: 0 },
      { kind: 'sticker', id: 'stamp', x: 0.78, y: 0.82, w: 0.24, rot: 0.15 },
      { kind: 'sticker', id: 'note', x: 0.36, y: 0.88, w: 0.42, rot: -0.04 },
    ],
  },
  {
    id: 'dossier', name: 'Dossier', background: 'concrete',
    items: [
      { kind: 'holder', id: 'dossier', x: 0.4, y: 0.32, w: 0.7, rot: -0.03 },
      { kind: 'holder', id: 'booth-slot', x: 0.7, y: 0.74, w: 0.44, rot: 0.03 },
      { kind: 'holder', id: 'pinned-card', x: 0.24, y: 0.76, w: 0.32, rot: -0.08 },
      { kind: 'sticker', id: 'binder-clip', x: 0.8, y: 0.12, w: 0.14, rot: 0.25 },
      { kind: 'sticker', id: 'tape', x: 0.24, y: 0.64, w: 0.26, rot: -0.3 },
      { kind: 'sticker', id: 'fig', x: 0.25, y: 0.92, w: 0.26, rot: 0 },
    ],
  },
];
