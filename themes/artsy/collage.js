// A Little Artsy collage kit: drawn toile, gingham, florals, linen, a lace doily and a notebook page; gilt frames,
// an oval locket frame, a taped polaroid, a lace card, an envelope, a postcard and a journal page with photo corners.
// Everything is invented. See js/collage/render.js for the contract. Realistic pieces from the owner's photos can be
// added later in collage/pieces.js, put before the drawn ones (as in the other booths).

import { rng, speckle, shadow, clearShadow, lgrad, rr } from '../../js/collage/paint.js';

const SERIF = "'Cormorant Garamond', Georgia, serif";
const SANS = "'Archivo', system-ui, sans-serif";
const HAND = "'Homemade Apple', cursive";
const TYPE = "'Courier New', ui-monospace, monospace";
const C = {
  cream: '#fbf6ec', paper: '#f7f0e2', ink: '#2e221c', burgundy: '#7a2233', velvet: '#5c1626', rose: '#d9a5a8', roseDark: '#b9707a',
  sage: '#a3ad8f', sageLight: '#bcc4a9', sageDark: '#6f7d5f', leaf: '#5d7048', brass: '#b8914a', brassLight: '#e2c27f', brassDark: '#7e5f27',
  lace: '#fffaf0', kraft: '#c49a6c', ink2: '#3a2c5a',
};
export const fonts = ['700 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"', '400 40px "Homemade Apple"', '800 40px "Archivo"'];

const gilt = (g, x0, y0, x1, y1) => lgrad(g, x0, y0, x1, y1, [[0, C.brassDark], [0.22, C.brassLight], [0.45, C.brass], [0.62, '#f3dba0'], [0.82, C.brass], [1, C.brassDark]]);
const flower = (g, cx, cy, r, petal = C.rose, centre = '#e8c86a', rot = 0) => {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.strokeStyle = C.leaf; g.lineWidth = r * 0.12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, r * 0.5); g.quadraticCurveTo(r * 0.3, r * 1.5, -r * 0.1, r * 2.4); g.stroke();
  g.fillStyle = C.leaf;
  g.beginPath(); g.ellipse(r * 0.45, r * 1.45, r * 0.45, r * 0.17, -0.6, 0, 7); g.fill();
  g.fillStyle = petal;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.55, r * 0.38, a, 0, 7); g.fill(); }
  g.fillStyle = centre; g.beginPath(); g.arc(0, 0, r * 0.26, 0, 7); g.fill();
  g.restore();
};
const lacePath = (g, x0, x1, y, s, down = true) => {
  g.beginPath(); g.moveTo(x0, y);
  for (let x = x0; x < x1 - 1e-6; x += s) g.arc(x + s / 2, y, s / 2, Math.PI, 0, down);
  g.lineTo(x1, y); g.closePath();
};
const washi = (g, cx, cy, w, h, rot, color) => {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = color; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = -w / 2; i < w / 2; i += h * 0.55) g.fillRect(i, -h / 2, h * 0.2, h);
  g.restore();
};

// ---- backgrounds ------------------------------------------------------------------------------------------------
const toileMotif = (g, kind, s, ink) => {
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = s * 0.03; g.lineCap = 'round';
  if (kind === 0) {   // a cottage under a tree
    g.beginPath(); g.moveTo(-s * 0.3, 0); g.lineTo(-s * 0.3, -s * 0.25); g.lineTo(-s * 0.1, -s * 0.42); g.lineTo(s * 0.1, -s * 0.25); g.lineTo(s * 0.1, 0); g.stroke();
    g.strokeRect(-s * 0.18, -s * 0.18, s * 0.08, s * 0.1);
    g.beginPath(); g.moveTo(s * 0.32, 0); g.lineTo(s * 0.32, -s * 0.35); g.stroke();
    for (const [x, y, r] of [[0.32, -0.5, 0.16], [0.2, -0.4, 0.12], [0.44, -0.4, 0.12]]) { g.beginPath(); g.arc(s * x, s * y, s * r, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(-s * 0.5, 0); g.quadraticCurveTo(0, -s * 0.06, s * 0.55, 0); g.stroke();
  } else if (kind === 1) {   // two birds on a branch
    g.beginPath(); g.moveTo(-s * 0.45, s * 0.05); g.quadraticCurveTo(0, -s * 0.1, s * 0.45, s * 0.02); g.stroke();
    for (const x of [-0.18, 0.16]) { g.beginPath(); g.ellipse(s * x, -s * 0.1, s * 0.1, s * 0.06, -0.2, 0, 7); g.fill(); g.beginPath(); g.arc(s * (x + 0.08), -s * 0.16, s * 0.04, 0, 7); g.fill(); }
    for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(s * (-0.4 + i * 0.2), s * 0.0 + (i % 2) * s * 0.04, s * 0.06, s * 0.025, 0.6, 0, 7); g.fill(); }
  } else {   // a bouquet in an urn
    g.beginPath(); g.moveTo(-s * 0.12, 0); g.quadraticCurveTo(-s * 0.16, -s * 0.12, -s * 0.06, -s * 0.18); g.lineTo(s * 0.06, -s * 0.18); g.quadraticCurveTo(s * 0.16, -s * 0.12, s * 0.12, 0); g.closePath(); g.stroke();
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.4; g.beginPath(); g.moveTo(0, -s * 0.18); g.lineTo(Math.cos(a) * s * 0.4, -s * 0.18 + Math.sin(a) * s * 0.4); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * s * 0.42, -s * 0.18 + Math.sin(a) * s * 0.42, s * 0.06, 0, 7); g.stroke(); }
  }
};
const drawnBackgrounds = [
  {
    id: 'toile', name: 'Rose toile',
    draw(g, W, H) {
      g.fillStyle = '#f6e2dd'; g.fillRect(0, 0, W, H);
      const s = W / 4, r = rng(5);
      for (let y = s * 0.7, j = 0; y < H + s; y += s * 0.8, j++) for (let x = (j % 2) * s / 2, i = 0; x < W + s; x += s, i++) {
        g.save(); g.translate(x + (r() - 0.5) * 20, y); toileMotif(g, (i + j) % 3, s * 0.9, 'rgba(160,80,92,0.75)'); g.restore();
      }
      speckle(g, W, H, Math.round((W * H) / 900), ['rgba(120,60,60,0.05)'], [0.5, 1.4], 3);
    },
  },
  {
    id: 'toile-sage', name: 'Sage toile',
    draw(g, W, H) {
      g.fillStyle = '#eef0e2'; g.fillRect(0, 0, W, H);
      const s = W / 4, r = rng(9);
      for (let y = s * 0.7, j = 0; y < H + s; y += s * 0.8, j++) for (let x = (j % 2) * s / 2, i = 0; x < W + s; x += s, i++) {
        g.save(); g.translate(x + (r() - 0.5) * 20, y); toileMotif(g, (i + 2 * j) % 3, s * 0.9, 'rgba(80,100,70,0.75)'); g.restore();
      }
    },
  },
  {
    id: 'gingham', name: 'Burgundy gingham',
    draw(g, W, H) {
      const T = W / 22;
      g.fillStyle = C.lace; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(122,34,51,0.3)';
      for (let i = 0; i * T < W + T; i += 2) g.fillRect(i * T, 0, T, H);
      for (let j = 0; j * T < H + T; j += 2) g.fillRect(0, j * T, W, T);
      g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1;   // a woven look
      for (let y = 0; y < H; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    },
  },
  {
    id: 'gingham-sage', name: 'Sage gingham',
    draw(g, W, H) {
      const T = W / 16;
      g.fillStyle = '#f7f3e6'; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(111,125,95,0.32)';
      for (let i = 0; i * T < W + T; i += 2) g.fillRect(i * T, 0, T, H);
      for (let j = 0; j * T < H + T; j += 2) g.fillRect(0, j * T, W, T);
    },
  },
  {
    id: 'florals', name: 'Ditsy florals',
    draw(g, W, H) {
      g.fillStyle = '#f4ead8'; g.fillRect(0, 0, W, H);
      const r = rng(21), n = Math.round((W * H) / 5200);
      for (let i = 0; i < n; i++) {
        const x = r() * W, y = r() * H, s = 9 + r() * 8;
        g.fillStyle = C.leaf; g.beginPath(); g.ellipse(x + s * 1.1, y + s * 0.4, s * 0.9, s * 0.35, 0.5, 0, 7); g.fill();
        g.fillStyle = [C.rose, C.burgundy, '#e8c9a0', '#b9a6d6'][Math.floor(r() * 4)];
        for (let k = 0; k < 5; k++) { const a = (k / 5) * 7; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, s * 0.45, 0, 7); g.fill(); }
        g.fillStyle = '#e8c86a'; g.beginPath(); g.arc(x, y, s * 0.25, 0, 7); g.fill();
      }
    },
  },
  {
    id: 'linen', name: 'Sage linen',
    draw(g, W, H) {
      g.fillStyle = C.sage; g.fillRect(0, 0, W, H);
      const r = rng(4);
      for (let y = 0; y < H; y += 3) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,240,0.06)' : 'rgba(40,50,30,0.06)'; g.fillRect(0, y, W, 1.5); }
      for (let x = 0; x < W; x += 3) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,240,0.05)' : 'rgba(40,50,30,0.05)'; g.fillRect(x, 0, 1.5, H); }
      speckle(g, W, H, Math.round((W * H) / 400), ['rgba(255,255,240,0.12)', 'rgba(40,50,30,0.1)'], [0.5, 1.5], 7);
    },
  },
  {
    id: 'doily', name: 'Lace doily',
    draw(g, W, H) {
      g.fillStyle = '#e9dcc3'; g.fillRect(0, 0, W, H);
      speckle(g, W, H, Math.round((W * H) / 600), ['rgba(120,95,70,0.07)'], [0.5, 2], 2);
      const cx = W / 2, cy = H / 2, R = W * 0.47, n = 30;
      shadow(g, 12, 4, 0.15);
      g.fillStyle = C.lace; g.beginPath();
      for (let i = 0; i <= n * 10; i++) { const a = (i / (n * 10)) * Math.PI * 2, k = 1 + 0.05 * Math.abs(Math.sin((a * n) / 2)); g.lineTo(cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k * 1.6); }
      g.closePath(); g.fill(); clearShadow(g);
      g.fillStyle = 'rgba(200,180,150,0.45)';
      for (const ring of [0.93, 0.82, 0.62, 0.4]) { const m = Math.round(n * 2 * ring); for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * R * ring, cy + Math.sin(a) * R * ring * 1.6, W * 0.008, 0, 7); g.fill(); } }
      g.strokeStyle = 'rgba(200,180,150,0.45)'; g.lineWidth = 2;
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.42, cy + Math.sin(a) * R * 0.67); g.lineTo(cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.96); g.stroke(); }
    },
  },
  {
    id: 'notebook', name: 'Notebook page',
    draw(g, W, H) {
      g.fillStyle = '#f7f0e2'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(110,140,170,0.35)'; g.lineWidth = 2;
      for (let y = 110; y < H; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.strokeStyle = 'rgba(190,80,90,0.5)'; g.beginPath(); g.moveTo(110, 0); g.lineTo(110, H); g.stroke();
      g.fillStyle = '#e4d6bb'; for (let y = 120; y < H; y += 220) { g.beginPath(); g.arc(46, y, 16, 0, 7); g.fill(); }
    },
  },
  {
    id: 'velvet', name: 'Burgundy velvet',
    draw(g, W, H) {
      g.fillStyle = lgrad(g, 0, 0, W, H, [[0, '#5c1626'], [0.45, '#842638'], [1, '#4a1120']]); g.fillRect(0, 0, W, H);
      const r = rng(8);
      for (let i = 0; i < 18; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,200,210,0.04)' : 'rgba(0,0,0,0.08)'; g.beginPath(); g.ellipse(r() * W, r() * H, W * (0.2 + r() * 0.3), H * 0.05, (r() - 0.5) * 0.6, 0, 7); g.fill(); }
      speckle(g, W, H, Math.round((W * H) / 250), ['rgba(0,0,0,0.08)', 'rgba(255,220,220,0.04)'], [0.5, 1.2], 5);
    },
  },
];

// ---- holders (a box 100 units tall, 100 × aspect wide) --------------------------------------------------------------
const drawnHolders = [
  {
    id: 'gilt-frame', name: 'Gilt frame', aspect: 0.8, accepts: 'photo', window: { x: 12, y: 12, w: 56, h: 76 },
    under(g) {
      shadow(g, 8, 3, 0.35);
      rr(g, 0, 0, 80, 100, 3, gilt(g, 0, 0, 80, 100));
      clearShadow(g);
      g.strokeStyle = 'rgba(126,95,39,0.6)'; g.lineWidth = 0.8; g.strokeRect(5, 5, 70, 90); g.strokeRect(10.5, 10.5, 59, 79);
      g.fillStyle = 'rgba(255,240,200,0.6)';
      for (let x = 3; x < 78; x += 3.2) for (const y of [2.6, 97.4]) { g.beginPath(); g.arc(x, y, 0.8, 0, 7); g.fill(); }
      for (let y = 3; y < 98; y += 3.2) for (const x of [2.6, 77.4]) { g.beginPath(); g.arc(x, y, 0.8, 0, 7); g.fill(); }
      for (const [cx, cy] of [[6, 6], [74, 6], [6, 94], [74, 94]]) { g.fillStyle = gilt(g, cx - 5, cy - 5, cx + 5, cy + 5); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; g.beginPath(); g.ellipse(cx + Math.cos(a) * 2.2, cy + Math.sin(a) * 2.2, 2.4, 1.4, a, 0, 7); g.fill(); } }
    },
    over(g) { g.fillStyle = 'rgba(255,250,235,0.08)'; g.fillRect(12, 12, 56, 76); },
  },
  {
    id: 'oval-frame', name: 'Oval locket', aspect: 0.78, accepts: 'photo', window: { x: 12, y: 12, w: 54, h: 76, oval: true },
    under(g) {
      shadow(g, 8, 3, 0.35);
      g.fillStyle = gilt(g, 0, 0, 78, 100); g.beginPath(); g.ellipse(39, 50, 39, 50, 0, 0, 7); g.fill();
      clearShadow(g);
      g.fillStyle = 'rgba(255,240,200,0.6)';
      for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; g.beginPath(); g.arc(39 + Math.cos(a) * 34, 50 + Math.sin(a) * 44.5, 0.9, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(126,95,39,0.7)'; g.lineWidth = 1; g.beginPath(); g.ellipse(39, 50, 28, 39, 0, 0, 7); g.stroke();
      g.fillStyle = '#2a2420'; g.beginPath(); g.ellipse(39, 50, 27, 38, 0, 0, 7); g.fill();
      g.fillStyle = gilt(g, 32, 0, 46, 8); g.beginPath(); g.arc(39, 2.5, 4, 0, 7); g.fill();   // the bail
    },
    over(g) {
      g.save(); g.beginPath(); g.ellipse(39, 50, 27, 38, 0, 0, 7); g.clip();
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(28, 28, 18, 9, -0.7, 0, 7); g.fill();
      g.restore();
      g.strokeStyle = gilt(g, 0, 0, 78, 100); g.lineWidth = 3; g.beginPath(); g.ellipse(39, 50, 27.5, 38.5, 0, 0, 7); g.stroke();
    },
  },
  {
    id: 'taped-polaroid', name: 'Taped polaroid', aspect: 0.84, accepts: 'photo', window: { x: 6, y: 6, w: 72, h: 72 },
    under(g) {
      shadow(g, 7, 3, 0.28);
      g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 84, 100);
      clearShadow(g);
      g.fillStyle = '#2a2420'; g.fillRect(6, 6, 72, 72);
    },
    over(g) {
      g.fillStyle = C.ink2; g.font = `400 5px ${HAND}`; g.textAlign = 'center'; g.fillText('a little moment', 42, 90);
      washi(g, 42, 2, 30, 8, -0.06, 'rgba(217,165,168,0.85)');
    },
  },
  {
    id: 'lace-card', name: 'Lace card', aspect: 0.78, accepts: 'photo', window: { x: 13, y: 12, w: 52, h: 60 },
    under(g) {
      shadow(g, 7, 3, 0.25);
      g.fillStyle = C.lace;
      g.beginPath();
      const s = 6.5;
      for (let x = 0; x < 78; x += s) g.arc(x + s / 2, 4, s / 2, Math.PI, 0, false);
      for (let y = 4; y < 96; y += s) g.arc(74, y + s / 2, s / 2, -Math.PI / 2, Math.PI / 2, false);
      for (let x = 78; x > 0; x -= s) g.arc(x - s / 2, 96, s / 2, 0, Math.PI, false);
      for (let y = 96; y > 4; y -= s) g.arc(4, y - s / 2, s / 2, Math.PI / 2, -Math.PI / 2, false);
      g.closePath(); g.fill();
      clearShadow(g);
      g.fillStyle = 'rgba(200,180,150,0.5)';
      for (let x = 7; x < 74; x += 4) for (const y of [8, 92]) { g.beginPath(); g.arc(x, y, 0.8, 0, 7); g.fill(); }
      for (let y = 10; y < 92; y += 4) for (const x of [8, 70]) { g.beginPath(); g.arc(x, y, 0.8, 0, 7); g.fill(); }
      g.fillStyle = '#2a2420'; g.fillRect(13, 12, 52, 60);
    },
    over(g) {
      g.fillStyle = C.burgundy; g.font = `italic 600 8px ${SERIF}`; g.textAlign = 'center'; g.fillText('with love', 39, 84);
    },
  },
  {
    id: 'envelope', name: 'Envelope', aspect: 1.25, accepts: 'photo', window: { x: 24, y: 4, w: 77, h: 58 },
    under(g) {
      shadow(g, 7, 3, 0.25);
      g.fillStyle = '#e9dcc0'; g.fillRect(6, 38, 113, 60);   // the back of the envelope
      clearShadow(g);
      g.fillStyle = '#fbf8f1'; g.fillRect(21, 1, 83, 64);   // the card slid half out
    },
    over(g) {
      g.fillStyle = '#efe3c9';   // the pocket front
      g.beginPath(); g.moveTo(6, 44); g.lineTo(62.5, 76); g.lineTo(119, 44); g.lineTo(119, 98); g.lineTo(6, 98); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,95,70,0.35)'; g.lineWidth = 0.6;
      g.beginPath(); g.moveTo(6, 98); g.lineTo(52, 66); g.moveTo(119, 98); g.lineTo(73, 66); g.stroke();
      g.fillStyle = C.burgundy; g.beginPath();   // a wax seal
      const r = rng(4);
      for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr2 = 8 + (r() - 0.5) * 1.6; g.lineTo(62.5 + Math.cos(a) * rr2, 78 + Math.sin(a) * rr2); }
      g.closePath(); g.fill();
      g.fillStyle = '#9a3346'; g.font = `italic 700 9px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('D', 62.5, 78.5);
      g.textBaseline = 'alphabetic';
      g.fillStyle = C.ink2; g.font = `400 4.6px ${HAND}`; g.fillText('for you, always', 62.5, 93);
    },
  },
  {
    id: 'postcard', name: 'Postcard', aspect: 1.45, accepts: 'photo', window: { x: 6, y: 8, w: 76, h: 84 },
    under(g) {
      shadow(g, 7, 3, 0.25);
      g.fillStyle = '#f7f0e2'; g.fillRect(0, 0, 145, 100);
      clearShadow(g);
      g.fillStyle = '#2a2420'; g.fillRect(6, 8, 76, 84);
      g.strokeStyle = 'rgba(122,34,51,0.4)'; g.lineWidth = 0.6;
      g.beginPath(); g.moveTo(88, 10); g.lineTo(88, 92); g.stroke();
      for (let y = 50; y < 92; y += 10) { g.beginPath(); g.moveTo(93, y); g.lineTo(139, y); g.stroke(); }
      g.fillStyle = C.sage; g.fillRect(118, 10, 21, 25);
      flower(g, 128.5, 19, 4, C.rose);
      g.fillStyle = C.ink; g.font = `800 3px ${SANS}`; g.textAlign = 'center'; g.fillText('LITTLE POST', 128.5, 32);
      g.fillStyle = C.ink2; g.font = `400 4px ${HAND}`; g.textAlign = 'left';
      g.fillText('wish you were here', 93, 26); g.fillText('x', 93, 36);
    },
  },
  {
    id: 'journal-page', name: 'Journal page', aspect: 0.62, accepts: 'strip', window: { x: 15, y: 9, w: 32, h: 82 },
    under(g) {
      shadow(g, 7, 3, 0.25);
      g.fillStyle = '#f7f0e2'; g.fillRect(0, 0, 62, 100);
      clearShadow(g);
      g.strokeStyle = 'rgba(110,140,170,0.3)'; g.lineWidth = 0.4;
      for (let y = 6; y < 100; y += 3.2) { g.beginPath(); g.moveTo(0, y); g.lineTo(62, y); g.stroke(); }
      g.strokeStyle = 'rgba(190,80,90,0.45)'; g.beginPath(); g.moveTo(8, 0); g.lineTo(8, 100); g.stroke();
      g.fillStyle = '#e4d6bb'; for (const y of [12, 50, 88]) { g.beginPath(); g.arc(3.5, y, 1.6, 0, 7); g.fill(); }
    },
    over(g) {
      g.fillStyle = C.kraft;   // photo corners
      for (const [x, y, sx, sy] of [[15, 9, 1, 1], [47, 9, -1, 1], [15, 91, 1, -1], [47, 91, -1, -1]]) {
        g.beginPath(); g.moveTo(x - sx * 1, y - sy * 1); g.lineTo(x + sx * 7, y - sy * 1); g.lineTo(x - sx * 1, y + sy * 7); g.closePath(); g.fill();
      }
      flower(g, 54, 20, 3.4, C.rose, '#e8c86a', 0.3);
      g.fillStyle = C.ink2; g.font = `400 3.2px ${HAND}`; g.textAlign = 'center';
      g.save(); g.translate(54, 62); g.rotate(-Math.PI / 2); g.fillText('keep this one', 0, 0); g.restore();
    },
  },
];

// ---- extra stickers (a box 100 units tall) --------------------------------------------------------------------------
const drawnStickers = [
  {
    id: 'bouquet', name: 'Posy', aspect: 0.75,
    draw(g) {
      g.strokeStyle = C.leaf; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(37, 96); g.quadraticCurveTo(37 + i * 3, 60, 37 + i * 8, 30 - Math.abs(i) * 2); g.stroke(); }
      const cols = [C.rose, C.burgundy, '#efe0b0', '#b9a6d6', C.rose, '#f0c8b8', C.burgundy];
      for (let i = -3; i <= 3; i++) { const x = 37 + i * 8, y = 26 - Math.abs(i) * 2; g.fillStyle = cols[i + 3]; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.cos(k) * 3.5, y + Math.sin(k) * 3.5, 3.4, 0, 7); g.fill(); } g.fillStyle = '#e8c86a'; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
      g.fillStyle = C.burgundy; g.beginPath(); g.moveTo(27, 62); g.lineTo(47, 62); g.lineTo(45, 70); g.lineTo(29, 70); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(37, 66); g.bezierCurveTo(20, 56, 18, 78, 37, 66); g.bezierCurveTo(56, 56, 58, 78, 37, 66); g.fill();
    },
  },
  {
    id: 'leaves', name: 'Dried leaves', aspect: 1.1,
    draw(g) {
      const r = rng(6);
      [['#b98a4a', 0.4], ['#8a6a3a', -0.5], [C.sageDark, 0.1]].forEach(([c, a], i) => {
        g.save(); g.translate(30 + i * 24, 52 + (r() - 0.5) * 16); g.rotate(a);
        g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 13, 34, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -32); g.lineTo(0, 42); g.stroke();
        for (let k = -24; k < 28; k += 8) { g.beginPath(); g.moveTo(0, k); g.lineTo(10, k - 7); g.moveTo(0, k); g.lineTo(-10, k - 7); g.stroke(); }
        g.restore();
      });
    },
  },
  {
    id: 'teacup', name: 'Teacup', aspect: 1.3,
    draw(g) {
      g.fillStyle = '#f4f0e6'; g.beginPath(); g.ellipse(64, 88, 56, 9, 0, 0, 7); g.fill();
      g.strokeStyle = C.brass; g.lineWidth = 1.5; g.beginPath(); g.ellipse(64, 88, 50, 7, 0, 0, 7); g.stroke();
      g.fillStyle = '#fbf8f1'; g.beginPath(); g.moveTo(26, 40); g.quadraticCurveTo(28, 86, 64, 86); g.quadraticCurveTo(100, 86, 102, 40); g.closePath(); g.fill();
      g.strokeStyle = '#fbf8f1'; g.lineWidth = 7; g.beginPath(); g.arc(106, 56, 11, -1.4, 1.6); g.stroke();
      g.fillStyle = '#7a4a2a'; g.beginPath(); g.ellipse(64, 40, 38, 6, 0, 0, 7); g.fill();
      g.strokeStyle = C.brass; g.lineWidth = 1.5; g.beginPath(); g.ellipse(64, 40, 38, 6, 0, 0, 7); g.stroke();
      flower(g, 50, 62, 6, C.rose); flower(g, 74, 66, 5, '#b9a6d6');
      g.strokeStyle = 'rgba(160,150,140,0.5)'; g.lineWidth = 1.5;
      for (const x of [52, 64, 76]) { g.beginPath(); g.moveTo(x, 30); g.bezierCurveTo(x - 6, 22, x + 6, 16, x, 6); g.stroke(); }
    },
  },
  {
    id: 'scissors', name: 'Scissors', aspect: 0.7,
    draw(g) {
      g.strokeStyle = C.burgundy; g.lineWidth = 6;
      g.beginPath(); g.ellipse(22, 80, 11, 13, 0.3, 0, 7); g.stroke(); g.beginPath(); g.ellipse(48, 80, 11, 13, -0.3, 0, 7); g.stroke();
      g.fillStyle = '#c0c4c8';
      g.beginPath(); g.moveTo(28, 68); g.lineTo(34, 54); g.lineTo(50, 4); g.lineTo(38, 56); g.lineTo(32, 70); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(42, 68); g.lineTo(36, 54); g.lineTo(20, 4); g.lineTo(32, 56); g.lineTo(38, 70); g.closePath(); g.fill();
      g.fillStyle = C.brass; g.beginPath(); g.arc(35, 55, 3, 0, 7); g.fill();
    },
  },
  {
    id: 'twine', name: 'Twine bow', aspect: 1.3,
    draw(g) {
      g.strokeStyle = '#b89062'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(65, 46); g.bezierCurveTo(30, 10, 10, 60, 65, 46); g.stroke();
      g.beginPath(); g.moveTo(65, 46); g.bezierCurveTo(100, 10, 120, 60, 65, 46); g.stroke();
      g.beginPath(); g.moveTo(63, 48); g.bezierCurveTo(56, 70, 44, 80, 40, 96); g.stroke();
      g.beginPath(); g.moveTo(67, 48); g.bezierCurveTo(74, 70, 88, 76, 94, 94); g.stroke();
      g.fillStyle = '#b89062'; g.beginPath(); g.arc(65, 47, 4, 0, 7); g.fill();
    },
  },
];

export const backgrounds = [...drawnBackgrounds];
export const holders = [...drawnHolders];
export const stickers = [...drawnStickers];

// ---- text: a romantic italic headline, handwriting, a label-maker strip, a typed tag ------------------------------------
export const textStyles = [
  { id: 'script', name: 'Romantic italic', sample: 'little things', font: `italic 600 {s}px ${SERIF}`, color: C.burgundy, lineHeight: 1.0, pad: 10 },
  { id: 'hand', name: 'Handwritten', sample: 'remember this day', font: `400 {s}px ${HAND}`, color: C.ink2, lineHeight: 1.55, pad: 14 },
  { id: 'label', name: 'Label maker', sample: 'forever', font: `800 {s}px ${SANS}`, color: C.lace, upper: true, spacing: 10, pad: 26,
    back: { color: C.burgundy, r: 10, inset: 0 } },
  { id: 'typed', name: 'Typed tag', sample: 'a little artsy', font: `700 {s}px ${TYPE}`, color: C.ink, pad: 34,
    back: { color: C.kraft, r: 6, inset: 0 } },
  { id: 'caps', name: 'Spaced capitals', sample: 'Memories', font: `600 {s}px ${SERIF}`, color: C.ink, upper: true, spacing: 14, pad: 10 },
];

// ---- templates (9:16 page; x, y centre and w are fractions of the page) ----------------------------------------------
export const templates = [
  {
    id: 'pressed', name: 'Pressed', background: 'doily',
    items: [
      { kind: 'text', id: 'script', text: 'little things', x: 0.5, y: 0.09, w: 0.7, rot: -0.03 },
      { kind: 'holder', id: 'oval-frame', x: 0.5, y: 0.36, w: 0.56, rot: 0 },
      { kind: 'holder', id: 'taped-polaroid', x: 0.3, y: 0.72, w: 0.4, rot: -0.08 },
      { kind: 'holder', id: 'lace-card', x: 0.72, y: 0.74, w: 0.38, rot: 0.07 },
      { kind: 'sticker', id: 'pressed-rose', x: 0.16, y: 0.2, w: 0.16, rot: -0.3 },
      { kind: 'sticker', id: 'bow', x: 0.5, y: 0.17, w: 0.22, rot: 0 },
      { kind: 'sticker', id: 'fern', x: 0.86, y: 0.42, w: 0.12, rot: 0.25 },
      { kind: 'text', id: 'hand', text: 'remember this day', x: 0.5, y: 0.94, w: 0.62, rot: -0.03 },
    ],
  },
  {
    id: 'love-letters', name: 'Love letters', background: 'toile',
    items: [
      { kind: 'holder', id: 'postcard', x: 0.5, y: 0.17, w: 0.82, rot: -0.04 },
      { kind: 'holder', id: 'envelope', x: 0.48, y: 0.5, w: 0.8, rot: 0.04 },
      { kind: 'text', id: 'label', text: 'forever', x: 0.66, y: 0.69, w: 0.44, rot: -0.05 },
      { kind: 'holder', id: 'gilt-frame', x: 0.3, y: 0.82, w: 0.34, rot: -0.06 },
      { kind: 'sticker', id: 'locket', x: 0.74, y: 0.87, w: 0.18, rot: 0.15 },
      { kind: 'sticker', id: 'stamp', x: 0.88, y: 0.33, w: 0.14, rot: 0.12 },
    ],
  },
  {
    id: 'journal', name: 'Journal', background: 'notebook',
    items: [
      { kind: 'text', id: 'caps', text: 'Memories', x: 0.56, y: 0.07, w: 0.62, rot: 0 },
      { kind: 'holder', id: 'journal-page', x: 0.36, y: 0.4, w: 0.54, rot: -0.05 },
      { kind: 'holder', id: 'taped-polaroid', x: 0.74, y: 0.3, w: 0.36, rot: 0.1 },
      { kind: 'sticker', id: 'receipt', x: 0.8, y: 0.6, w: 0.2, rot: 0.08 },
      { kind: 'text', id: 'typed', text: 'a little artsy', x: 0.5, y: 0.78, w: 0.56, rot: -0.03 },
      { kind: 'sticker', id: 'paperclip', x: 0.2, y: 0.17, w: 0.06, rot: 0.1 },
      { kind: 'sticker', id: 'bouquet', x: 0.22, y: 0.88, w: 0.2, rot: -0.1 },
      { kind: 'sticker', id: 'kraft-tag', x: 0.7, y: 0.9, w: 0.3, rot: 0.08 },
    ],
  },
];
