// Y2K Digicam: frames, stickers, caption and date stamp for the printed strip (js/decor.js describes the contract).
// Design rules: docs/STYLE.md section 5. Pink, lilac and baby blue; chrome and glitter as materials.

const PINK = '#ff4fa3', PINK_SOFT = '#ffb3d9', BLUE = '#7fd6ff', LILAC = '#c9b6f2', NAVY = '#1b1f3a', YELLOW = '#ffe27a';
const ROUND = "'Fredoka', 'Trebuchet MS', sans-serif", LCD = "'VT323', ui-monospace, monospace";

export const fonts = ['600 40px "Fredoka"', '400 40px "VT323"'];

export const caption = { font: (px) => `600 ${px}px ${ROUND}`, color: '#e0388f' };

/** The digicam date: orange LCD digits in the corner of the last photo ('YY MM DD). */
export function dateStamp(ctx, { slots }, date) {
  const s = slots[slots.length - 1];
  const yy = String(date.getFullYear()).slice(2), mm = String(date.getMonth() + 1).padStart(2, '0'), dd = String(date.getDate()).padStart(2, '0');
  const size = Math.round(Math.min(s.w, s.h) * 0.11);
  ctx.font = `${size}px ${LCD}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(255,120,30,0.85)';
  ctx.shadowBlur = size * 0.25;
  ctx.fillStyle = '#ff9a3c';
  ctx.fillText(`'${yy} ${mm} ${dd}`, s.x + s.w - size * 1.5, s.y + s.h - size * 1.0);
}

// ---- shared drawing -----------------------------------------------------------------------------------------------
const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const starPath = (g, cx, cy, r, inner = 0.45, rot = 0) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + rot + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r;
    i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
};
const heartPath = (g, cx, cy, s) => {
  g.beginPath();
  g.moveTo(cx, cy + s * 0.9);
  g.bezierCurveTo(cx - s * 1.5, cy - s * 0.1, cx - s * 0.75, cy - s * 1.15, cx, cy - s * 0.45);
  g.bezierCurveTo(cx + s * 0.75, cy - s * 1.15, cx + s * 1.5, cy - s * 0.1, cx, cy + s * 0.9);
  g.closePath();
};
// a glossy jelly fill: the colour, a darker rim and a white highlight
const jelly = (g, color, rim, box) => {
  const gr = g.createLinearGradient(0, box.y, 0, box.y + box.h);
  gr.addColorStop(0, color); gr.addColorStop(1, rim);
  g.fillStyle = gr; g.fill();
  g.lineWidth = box.h * 0.035; g.strokeStyle = rim; g.stroke();
};
const shine = (g, x, y, rx, ry, rot = -0.4) => { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
const glitter = (ctx, x0, y0, w, h, n, seed) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.85)' : r() < 0.5 ? 'rgba(255,79,163,0.55)' : 'rgba(127,214,255,0.6)';
    ctx.beginPath(); ctx.arc(x0 + r() * w, y0 + r() * h, 1 + r() * 2.6, 0, 7); ctx.fill();
  }
};
const chromeFill = (ctx, x0, x1) => {
  const gr = ctx.createLinearGradient(x0, 0, x1, 0);
  [[0, '#c9cfdb'], [0.2, '#f4f6fa'], [0.35, '#ffffff'], [0.52, '#c3c9d6'], [0.72, '#eef1f6'], [0.88, '#9aa3b5'], [1, '#c9cfdb']].forEach(([t, c]) => gr.addColorStop(t, c));
  return gr;
};

// ---- frames -------------------------------------------------------------------------------------------------------
export const frames = [
  {
    id: 'chrome',
    name: 'Chrome bezel',
    colors: { paper: '#e3e7ef', ink: NAVY, muted: '#5a6390' },
    under(ctx, { width, height }) {
      ctx.fillStyle = chromeFill(ctx, 0, width); ctx.fillRect(0, 0, width, height);
      const r = rng(3);
      for (let i = 0; i < 260; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(110,118,140,0.15)'; ctx.fillRect(r() * width, 0, 1 + r() * 2, height); }
    },
    over(ctx, { slots }) {
      for (const s of slots) {
        ctx.lineWidth = 16; ctx.strokeStyle = '#2a2f45';
        ctx.beginPath(); ctx.roundRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16, 22); ctx.stroke();
        const u = Math.min(s.w, s.h) * 0.06;   // the LCD overlay: corner brackets, REC, battery
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(2, u * 0.12);
        const m = u * 0.9, L = u * 1.3;
        for (const [x, y, dx, dy] of [[s.x + m, s.y + m, 1, 1], [s.x + s.w - m, s.y + m, -1, 1], [s.x + m, s.y + s.h - m, 1, -1], [s.x + s.w - m, s.y + s.h - m, -1, -1]]) {
          ctx.beginPath(); ctx.moveTo(x, y + dy * L); ctx.lineTo(x, y); ctx.lineTo(x + dx * L, y); ctx.stroke();
        }
        ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(s.x + m + u * 0.9, s.y + m + u * 1.25, u * 0.32, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = `${Math.round(u * 1.1)}px ${LCD}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillText('REC', s.x + m + u * 1.45, s.y + m + u * 1.25);
        const bx = s.x + s.w - m - u * 2.6, by = s.y + m + u * 0.85;
        ctx.strokeRect(bx, by, u * 1.9, u * 0.85); ctx.fillRect(bx + u * 1.9, by + u * 0.25, u * 0.18, u * 0.35);
        ctx.fillRect(bx + u * 0.18, by + u * 0.18, u * 1.15, u * 0.5);
      }
    },
  },
  {
    id: 'glitter',
    name: 'Glitter stars',
    colors: { paper: '#ffd6ea', ink: '#c2307a', muted: '#a8538a' },
    under(ctx, { width, height }) { glitter(ctx, 0, 0, width, height, Math.round((width * height) / 900), 11); },
    over(ctx, { slots, width, footerTop }) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12;
      for (const s of slots) { ctx.beginPath(); ctx.roundRect(s.x - 6, s.y - 6, s.w + 12, s.h + 12, 16); ctx.stroke(); }
      const r = rng(5), cols = [PINK, BLUE, YELLOW, '#ffffff', LILAC];
      const spots = [];
      for (const s of slots) spots.push([s.x - 4, s.y + s.h * r()], [s.x + s.w + 4, s.y + s.h * r()], [s.x + s.w * r(), s.y - 4]);
      spots.push([width * 0.12, footerTop + 40], [width * 0.88, footerTop + 60]);
      spots.forEach(([x, y], i) => {
        const rad = 14 + r() * 22;
        starPath(ctx, x, y, rad, 0.45, r()); ctx.fillStyle = cols[i % cols.length]; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke();
      });
    },
  },
  {
    id: 'window',
    name: 'Retro window',
    colors: { paper: '#e7dbfb', ink: NAVY, muted: '#5a6390' },
    under(ctx, { width, height }) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';   // a faint pixel grid
      for (let y = 0; y < height; y += 24) for (let x = (y / 24) % 2 ? 12 : 0; x < width; x += 24) ctx.fillRect(x, y, 6, 6);
    },
    over(ctx, { slots, width, footerTop }) {
      slots.forEach((s, i) => {
        const bar = Math.max(30, Math.round(s.h * 0.1));
        ctx.lineWidth = 5; ctx.strokeStyle = NAVY;
        ctx.beginPath(); ctx.roundRect(s.x - 2, s.y - 2, s.w + 4, s.h + 4, 10); ctx.stroke();
        const gr = ctx.createLinearGradient(0, s.y, 0, s.y + bar);
        gr.addColorStop(0, '#fdfbff'); gr.addColorStop(1, '#d9def0');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(s.x, s.y, s.w, bar, [8, 8, 0, 0]); ctx.fill();
        ctx.fillStyle = NAVY; ctx.fillRect(s.x, s.y + bar - 2, s.w, 3);
        ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s.x + bar * (0.6 + k * 0.62), s.y + bar / 2, bar * 0.2, 0, 7); ctx.fill(); });
        ctx.fillStyle = NAVY; ctx.font = `${Math.round(bar * 0.75)}px ${LCD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`photo_0${i + 1}.jpg`, s.x + s.w / 2, s.y + bar / 2 + 1);
      });
      // pixel hearts in the footer corners
      const px = 7, heart = ['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'];
      for (const [x0, c] of [[50, PINK], [width - 50 - 8 * px, BLUE]]) {
        ctx.fillStyle = c;
        heart.forEach((row, y) => [...row].forEach((b, x) => { if (b === '1') ctx.fillRect(x0 + x * px, footerTop + 40 + y * px, px, px); }));
      }
    },
  },
];

// ---- stickers (each draws into a box 100 units tall, 100 × aspect wide) -------------------------------------------
const bubbleWord = (word, fill, rim, aspect) => ({
  aspect,
  draw(g) {
    const w = 100 * aspect;
    g.font = `700 74px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 16; g.strokeStyle = '#ffffff'; g.strokeText(word, w / 2, 54);
    g.lineWidth = 6; g.strokeStyle = rim; g.strokeText(word, w / 2, 54);
    const gr = g.createLinearGradient(0, 18, 0, 90);
    fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c));
    g.fillStyle = gr; g.fillText(word, w / 2, 54);
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(0, 22, w, 16); g.restore();
  },
});

export const stickers = [
  { id: 'star-pink', name: 'Pink star', draw(g) { starPath(g, 50, 53, 46, 0.46); jelly(g, '#ff8cc6', '#d92f86', { y: 7, h: 92 }); shine(g, 37, 36, 9, 5); } },
  { id: 'star-blue', name: 'Blue star', draw(g) { starPath(g, 50, 53, 46, 0.46, 0.25); jelly(g, '#b9ebff', '#3d9fd6', { y: 7, h: 92 }); shine(g, 40, 34, 9, 5); } },
  { id: 'heart', name: 'Heart', aspect: 1.1, draw(g) { heartPath(g, 55, 52, 40); jelly(g, '#ff7fbf', '#cf2a7c', { y: 10, h: 86 }); shine(g, 38, 34, 10, 6); } },
  {
    id: 'sparkle', name: 'Sparkle',
    draw(g) {
      g.fillStyle = '#ffffff'; g.strokeStyle = '#8fd8ff'; g.lineWidth = 3;
      for (const [x, y, r] of [[50, 50, 44], [84, 18, 13]]) {
        g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); g.stroke();
      }
    },
  },
  {
    id: 'butterfly', name: 'Butterfly', aspect: 1.2,
    draw(g) {
      for (const sx of [-1, 1]) {
        g.save(); g.translate(60, 52); g.scale(sx, 1);
        g.beginPath(); g.ellipse(24, -16, 24, 30, 0.5, 0, 7); jelly(g, '#b9ebff', '#3d9fd6', { y: -46, h: 60 });
        g.beginPath(); g.ellipse(18, 22, 15, 20, -0.5, 0, 7); jelly(g, '#ffb3d9', '#d92f86', { y: 2, h: 40 });
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(26, -22, 5, 0, 7); g.fill();
        g.restore();
      }
      g.fillStyle = NAVY; g.beginPath(); g.ellipse(60, 52, 4, 30, 0, 0, 7); g.fill();
      g.strokeStyle = NAVY; g.lineWidth = 2.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(58, 24); g.quadraticCurveTo(50, 8, 42, 6); g.moveTo(62, 24); g.quadraticCurveTo(70, 8, 78, 6); g.stroke();
    },
  },
  {
    id: 'flip-phone', name: 'Flip phone', aspect: 0.5,
    draw(g) {
      g.beginPath(); g.roundRect(6, 4, 38, 46, 9); jelly(g, '#ffc6e2', '#e0569a', { y: 4, h: 46 });
      g.fillStyle = '#bfe8ff'; g.beginPath(); g.roundRect(12, 12, 26, 26, 4); g.fill();
      g.fillStyle = NAVY; g.font = `11px ${LCD}`; g.textAlign = 'center'; g.fillText('<3', 25, 28);
      g.beginPath(); g.roundRect(6, 50, 38, 46, 9); jelly(g, '#ffc6e2', '#e0569a', { y: 50, h: 46 });
      g.fillStyle = '#fff6fb';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { g.beginPath(); g.arc(15 + c * 10, 60 + r * 8.5, 3, 0, 7); g.fill(); }
      shine(g, 16, 10, 6, 3, -0.2);
    },
  },
  { id: 'cool', name: 'cool', ...bubbleWord('cool', ['#ffffff', '#d4dbe8', '#9aa3b5', '#eef1f6'], '#6a7389', 2.1) },
  { id: 'xoxo', name: 'xoxo', ...bubbleWord('xoxo', ['#ffd1e8', '#ff7fbf', '#e0388f'], '#b81f6e', 2.3) },
  {
    id: 'note-to-self', name: 'Note to self', aspect: 2.2,
    draw(g) {
      const w = 216;
      g.fillStyle = '#ffffff'; g.strokeStyle = NAVY; g.lineWidth = 3;
      g.beginPath(); g.roundRect(4, 6, w, 88, 8); g.fill(); g.stroke();
      const gr = g.createLinearGradient(0, 6, 0, 30); gr.addColorStop(0, '#ffd1e8'); gr.addColorStop(1, '#ff8cc6');
      g.fillStyle = gr; g.beginPath(); g.roundRect(5.5, 7.5, w - 3, 22, [7, 7, 0, 0]); g.fill();
      g.fillStyle = NAVY; g.fillRect(5.5, 29, w - 3, 2);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(17 + k * 13, 18.5, 4.2, 0, 7); g.fill(); });
      g.fillStyle = NAVY; g.font = `20px ${LCD}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText('note to self:', 16, 50); g.fillText('be kind to yourself <3', 16, 72, w - 24);
    },
  },
];
