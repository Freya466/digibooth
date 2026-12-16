// Minimal Editorial: frames, stickers and caption for the printed strip (js/decor.js describes the contract).
// Design rules: docs/STYLE.md section 4. Calm and sparse: black ink, warm white paper, one burgundy accent.

const INK = '#141311', PAPER = '#f9f9f7', ACCENT = '#7a2e35', OLIVE = '#6f7656';
const SERIF = "'Bodoni Moda', Georgia, serif", SANS = "'Archivo', system-ui, sans-serif", SCRIPT = "'Pinyon Script', cursive";

export const fonts = ['italic 500 40px "Bodoni Moda"', '500 40px "Bodoni Moda"', '600 40px "Archivo"', '40px "Pinyon Script"'];

export const caption = { font: (px) => `italic 500 ${px}px ${SERIF}` };

// ---- frames -------------------------------------------------------------------------------------------------------
const keylines = (ctx, slots, { color, width, offset }) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  for (const s of slots) ctx.strokeRect(s.x - offset, s.y - offset, s.w + offset * 2, s.h + offset * 2);
};

export const frames = [
  {
    id: 'gallery-mat',
    name: 'Gallery mat',
    colors: { paper: PAPER, ink: INK, muted: '#66655f' },
    over(ctx, { slots, width, height }) {
      keylines(ctx, slots, { color: INK, width: 3, offset: 12 });
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(22, 22, width - 44, height - 44);
    },
  },
  {
    id: 'contact-sheet',
    name: 'Contact sheet',
    colors: { paper: '#151412', ink: '#f3f1ec', muted: '#a19d95' },
    over(ctx, { slots, width, height, footerTop }) {
      // sprocket holes down both edges, frame numbers in the gaps, like a strip of 35 mm film
      ctx.fillStyle = 'rgba(243,241,236,0.88)';
      for (let y = 40; y < footerTop - 20; y += 74) {
        for (const x of [17, width - 17 - 24]) { ctx.beginPath(); ctx.roundRect(x, y, 24, 34, 5); ctx.fill(); }
      }
      ctx.font = `600 24px ${SANS}`;
      ctx.fillStyle = '#e0a03c';
      ctx.textBaseline = 'middle';
      slots.forEach((s, i) => {
        ctx.textAlign = 'left';
        ctx.fillText(`${i + 1}A  ▸`, s.x, s.y + s.h + 19);
        ctx.textAlign = 'right';
        ctx.fillText('DIGIBOOTH 400', s.x + s.w, s.y + s.h + 19);
      });
    },
  },
  {
    id: 'burgundy',
    name: 'Burgundy edition',
    colors: { paper: ACCENT, ink: '#f6efe6', muted: '#e3cfc8' },
    over(ctx, { slots, width, height }) {
      keylines(ctx, slots, { color: '#f6efe6', width: 3, offset: 12 });
      ctx.strokeStyle = 'rgba(246,239,230,0.7)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(20, 20, width - 40, height - 40);
      ctx.strokeRect(28, 28, width - 56, height - 56);
    },
  },
];

// ---- stickers (each draws into a box 100 units tall, 100 × aspect wide) -------------------------------------------
const specks = (g, w, h, n, color, seed = 7) => {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = color;
  for (let i = 0; i < n; i++) { g.beginPath(); g.arc(r() * w, r() * h, 0.4 + r() * 1.3, 0, 7); g.fill(); }
};

export const stickers = [
  {
    id: 'tape', name: 'Washi tape', aspect: 3.2,
    draw(g) {
      const w = 320, teeth = 9;
      g.beginPath();
      g.moveTo(8, 22);
      for (let i = 0; i <= teeth; i++) g.lineTo(i % 2 ? 2 : 10, 22 + (i * 56) / teeth);
      g.lineTo(w - 8, 78);
      for (let i = teeth; i >= 0; i--) g.lineTo(i % 2 ? w - 2 : w - 10, 22 + (i * 56) / teeth);
      g.closePath();
      g.fillStyle = 'rgba(222,208,182,0.82)';
      g.fill();
      g.save(); g.clip();
      g.fillStyle = 'rgba(255,255,255,0.22)';
      for (let x = -40; x < w; x += 26) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 12, 22); g.lineTo(x + 40, 78); g.lineTo(x + 28, 78); g.fill(); }
      g.restore();
    },
  },
  {
    id: 'stamp', name: 'Stamp', aspect: 1,
    draw(g) {
      g.strokeStyle = ACCENT; g.fillStyle = ACCENT;
      g.lineWidth = 4; g.beginPath(); g.arc(50, 50, 46, 0, 7); g.stroke();
      g.lineWidth = 1.5; g.beginPath(); g.arc(50, 50, 39, 0, 7); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `600 9px ${SANS}`; g.fillText('ISSUE 01', 50, 27);
      g.font = `italic 500 19px ${SERIF}`; g.fillText('Digibooth', 50, 51);
      g.font = `600 9px ${SANS}`; g.fillText('GALLERY', 50, 74);
      g.globalCompositeOperation = 'destination-out';
      specks(g, 100, 100, 70, 'rgba(0,0,0,0.75)');
    },
  },
  {
    id: 'fig', name: 'Fig. label', aspect: 2.2,
    draw(g) {
      g.fillStyle = PAPER; g.fillRect(4, 18, 212, 64);
      g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(4, 18, 212, 64);
      g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `italic 500 34px ${SERIF}`; g.fillText('Fig. 1.', 110, 52);
    },
  },
  {
    id: 'note', name: 'With love', aspect: 2.6,
    draw(g) {
      g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `64px ${SCRIPT}`; g.fillText('with love', 130, 54);
    },
  },
  {
    id: 'arrow', name: 'Arrow', aspect: 2,
    draw(g) {
      g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(10, 72); g.bezierCurveTo(60, 20, 120, 88, 182, 38); g.stroke();
      g.beginPath(); g.moveTo(160, 30); g.lineTo(184, 37); g.lineTo(172, 60); g.stroke();
    },
  },
  {
    id: 'circle', name: 'Circled', aspect: 1.3,
    draw(g) {
      g.strokeStyle = ACCENT; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = -0.4 + (i / 60) * (Math.PI * 2 + 0.5), r = 1 + i * 0.0016;
        const x = 65 + Math.cos(a) * 58 * r, y = 50 + Math.sin(a) * 42 * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    },
  },
  {
    id: 'sprig', name: 'Olive sprig', aspect: 0.62,
    draw(g) {
      g.strokeStyle = '#5d5a43'; g.lineWidth = 2.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(31, 98); g.quadraticCurveTo(24, 50, 34, 4); g.stroke();
      for (let i = 0; i < 9; i++) {
        const t = 0.1 + i * 0.1, y = 98 - t * 94, x = 31 - Math.sin(t * 3) * 5, side = i % 2 ? 1 : -1;
        g.save(); g.translate(x, y); g.rotate(side * 0.9 - 0.2);
        g.fillStyle = i % 3 ? OLIVE : '#8c9272';
        g.beginPath(); g.ellipse(0, -11, 4.5, 12, 0, 0, 7); g.fill();
        g.restore();
      }
    },
  },
];
