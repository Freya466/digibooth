// Retro Rock: the landing room as a pop-up paper diorama (docs/references/retro.webp).
// The engine (js/paper/stage.js) creates the harness with settings() and calls build(H) to place the pieces.
// Design rules: docs/STYLE.md section 6. After changing anything printed here, re-bake: node tools/bake-paper.mjs retro
//
// PAPER SPEC
// BRIEF    An indie-rock den in the 70s: walls papered edge to edge with gig posters, clippings, film strips and vinyl,
//          a string of warm bulbs, a glowing ON AIR sign, a checkered floor, a zebra rug, a guitar, an amp, a record
//          crate, a mustard armchair, a side table with a record player and a lava lamp. In the middle a burgundy
//          wooden booth with brass corners, a bulb-lit marquee "PHOTOBOOTH" sign and a red velvet curtain.
// SUBJECT  The booth, slightly right of centre; the reader sees the marquee and the velvet curtain first.
// STOCK    matte card; wood is printed as grain lines, brass as warm gold bands, velvet as deep pleats.
// PALETTE  cream #f1e8d6 · burgundy #6e1d24 · brass #c39a45 · espresso #2a1712 · ON AIR orange #ff5a26 ·
//          mustard #c8902f · racing green #2f4a33 · faded blue #5d7fa3 · black tile #1d1a19
// LIGHT    a warm low key #ffd9a8 from the left, a cool dim fill; glowing bulbs, marquee, ON AIR and lava lamp.
// LENS     fov 26, pitch 37, a band on the booth and the props, soft blur at the top and bottom.
// GROUND   black-and-cream checkered tiles with scuffs; a zebra rug and a flyer printed into the page.
// LAYOUT   back wall in three staggered collage panels (posters left, the middle behind the booth, ON AIR and a photo
//          shelf right), booth centre right, guitar + amp + record crate left, armchair + side table right, records
//          leaning on the wall, a big strip and a cassette at the front.
// TYPES    flat cards (walls, posters, guitar, sleeves), prism folds (booth, amp, crate, armchair, table), glowing prints.
// SOUND    the kit's soft paper flaps, muted with the app's sound setting.
//
// Every band, venue and record name here is invented. No real artists, venues or brands.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold } from 'papercraft/lib/paperkit-3d.js';

const C = {
  cream: '#f1e8d6', creamDark: '#e2d4b8', paper: '#efe3c8', ink: '#2a1712',
  burgundy: '#6e1d24', burgundyDark: '#4a1117', velvet: '#8e1622',
  brass: '#c39a45', brassLight: '#e7c77a', brassDark: '#8d6a26',
  orange: '#ff5a26', mustard: '#c8902f', green: '#2f4a33', blue: '#5d7fa3', pink: '#e7a4a4', grey: '#8f8a80',
  tileDark: '#1d1a19', tileLight: '#ece4d2', wood: '#7a4a2b', woodDark: '#4e2d18', black: '#151212',
};
const SERIF = "'Fraunces', Georgia, serif", SANS = "'Archivo', system-ui, sans-serif";
const { shade, mix } = P2;

const BANDS = ['THE VELVET STATIC', 'PAPER WOLVES', 'NEON HYMNS', 'LOW TIDE CLUB', 'CASSETTE HEARTS', 'MIDNIGHT DINER',
  'SUNDAY RIOT', 'THE FLOOR TOMS', 'BLUE MOTEL', 'STATIC BLOOM', 'THE LATE SHOWS', 'GOLDEN HOUR GANG', 'WILD ARCADE',
  'THE ECHO ROOM', 'VELOUR', 'HEARTBREAK HOTLINE'];
const LINES = ['LIVE · FRI 9PM', 'ONE NIGHT ONLY', 'ALL AGES', "TOUR '77", 'THE BASEMENT', 'DOORS 8PM', 'SOLD OUT', 'NEW LP OUT NOW'];

/** createHarness options. tall: a frame taller than wide; coarse: a touch screen (a lighter lens). */
export function settings({ tall = false, coarse = false } = {}) {
  return {
    ground: C.tileLight, stock: '#f6efe2',
    bounds: { x0: -90, x1: 90, z0: -45, z1: 45 },
    view: { pitch: 37, dist: 68, fov: 26, target: [2, 8, -6.5], ...(tall ? { closer: 1.25, subjectY: -0.1 } : {}) },
    focus: [2, 5, -6], subject: [3, -6],
    light: { key: '#ffd9a8', keyIntensity: 2.8, keyDir: [-0.85, 0.95, 0.3], fill: '#cdd6ee', fillIntensity: 0.9, fillDir: [0.3, 0.55, 1.0],
             sky: '#f6e7cf', ground: '#8a6a52', skyIntensity: 0.5, leak: '#5a2418', shadowExtent: 45 },
    lens: { taps: coarse ? 24 : 40, ao: coarse ? 0.8 : 1.15, focusBand: 0.42, ramp: 0.34, maxBlur: 12, haze: '#efe0c6', hazeAmount: 0.12, aoTint: '#3a1d12', shadowTint: '#2a140c',
            tint: [1.03, 0.99, 0.95], saturation: 1.08, exposure: 0.86, contrast: 1.16, greenDesat: 0.15, vignette: 0.06 },
  };
}

/** Fonts the prints use (loaded before printing so live painting matches the bake). */
export const fonts = ['700 40px "Fraunces"', 'italic 600 40px "Fraunces"', '800 40px "Archivo"', '600 40px "Archivo"'];

/** Places every piece. Returns what the engine animates and hit-tests. */
export function build(H) {
  const { popup } = H;
  const rnd = P2.rng(77);

  // ---- helpers ----------------------------------------------------------------------------------------------------
  const rectPath = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
  const roundPath = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const circlePath = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
  const starPts = (cx, cy, r, inner = 0.45, rot = 0) => {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + rot + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    return pts;
  };
  const polyPath = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  const starPath = (cx, cy, r, rot = 0) => polyPath(starPts(cx, cy, r, 0.45, rot));
  const octPath = (cx, cy, r) => polyPath([...Array(8)].map((_, i) => [cx + Math.cos(Math.PI / 8 + (i * Math.PI) / 4) * r, cy + Math.sin(Math.PI / 8 + (i * Math.PI) / 4) * r]));
  const heartPath = (cx, cy, s) => { const p = new Path2D(); p.moveTo(cx, cy - s); p.bezierCurveTo(cx - 1.6 * s, cy, cx - 0.9 * s, cy + 1.2 * s, cx, cy + 0.5 * s); p.bezierCurveTo(cx + 0.9 * s, cy + 1.2 * s, cx + 1.6 * s, cy, cx, cy - s); return p; };
  // upright text inside a P.draw / P.layer function (y-up shape units), optionally turned
  const txt = (g, P, s, x, y, size, { font = SANS, weight = 700, italic = false, color = C.ink, align = 'center', rot = 0, maxW = null } = {}) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(1 / P.ppu, -1 / P.ppu);
    g.font = `${italic ? 'italic ' : ''}${weight} ${size * P.ppu}px ${font}`;
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    maxW ? g.fillText(s, 0, 0, maxW * P.ppu) : g.fillText(s, 0, 0);
    g.restore();
  };
  // brass: warm gold bands across x0..x1
  const brass = (x0, x1, y1 = 20) => (P) => {
    P.draw((g) => {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      [[0, C.brassDark], [0.3, C.brass], [0.5, C.brassLight], [0.7, C.brass], [1, C.brassDark]].forEach(([t, c]) => gr.addColorStop(t, c));
      g.fillStyle = gr; g.fillRect(x0 - 1, -1, x1 - x0 + 2, y1 + 2);
    });
  };
  // lacquered burgundy wood: a vertical gradient with grain lines
  const wood = (x0, x1, y1, base = C.burgundy, seed = 1) => (P) => {
    const r = P2.rng(seed);
    P.gradient(shade(base, 0.06), shade(base, -0.12), 0.2);
    P.draw((g) => {
      for (let i = 0; i < (x1 - x0) * 9; i++) {
        g.strokeStyle = r() < 0.5 ? 'rgba(20,4,6,0.22)' : 'rgba(255,200,180,0.08)';
        g.lineWidth = 0.02 + r() * 0.05;
        const x = x0 + r() * (x1 - x0);
        g.beginPath(); g.moveTo(x, -1); g.bezierCurveTo(x + 0.15, y1 * 0.3, x - 0.15, y1 * 0.6, x + 0.05, y1 + 1); g.stroke();
      }
    });
    P.innerShade('#1a0508', { alpha: 0.22, blurPx: 12 });
  };
  // glow in a colour (the mask is painted in colour; the card's emissive is set to white by lit())
  const neon = (P, path, color) => P.glow((g) => { g.fillStyle = color; g.fill(path); });
  const lit = (handle, k = 0.9) => handle.group.traverse((o) => { const ms = [].concat(o.material || []); for (const m of ms) if (m.emissiveMap) { m.emissive.set('#ffffff'); m.emissiveIntensity = k; } });
  // warm bulbs along a sagging wire from (x0, y0) to (x1, y1)
  const bulbString = (P, x0, y0, x1, y1, n, sag = 1.2) => {
    const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * sag];
    P.layer((g) => { g.lineWidth = 0.08; g.strokeStyle = '#221a14'; g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(i / 40); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }, '#221a14', { depth: 0.15, lip: 0, shadow: 0.6 });
    const bulbs = new Path2D();
    for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n); bulbs.moveTo(x + 0.28, y - 0.35); bulbs.ellipse(x, y - 0.35, 0.28, 0.36, 0, 0, 7); }
    P.layer(bulbs, '#ffe6a8', { depth: 0.3, lip: 0.5 }); neon(P, bulbs, '#ffc46b');
  };
  // a vinyl record (front): black with grooves and a coloured label
  const vinyl = (P, x, y, r, label) => {
    P.layer(circlePath(x, y, r), '#121010', { depth: 0.5, rim: 0.2 });
    P.draw((g) => { g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 0.03; for (let k = 0.42; k < 0.97; k += 0.07) { g.beginPath(); g.arc(x, y, r * k, 0, 7); g.stroke(); } });
    P.layer(circlePath(x, y, r * 0.34), label, { depth: 0.15, lip: 0.3 });
    P.draw((g) => { g.fillStyle = '#121010'; g.beginPath(); g.arc(x, y, r * 0.04, 0, 7); g.fill(); });
  };
  // a band photo: heads and shoulders in a grey print
  const band = (P, x, y, w, h, n, tone = '#3b3532', bg = '#bdb5a8') => {
    P.draw((g) => { g.fillStyle = bg; g.fillRect(x, y, w, h); });
    P.draw((g) => {
      g.fillStyle = tone;
      for (let i = 0; i < n; i++) {
        const cx = x + w * ((i + 0.5) / n), s = w / n;
        g.beginPath(); g.ellipse(cx, y, s * 0.42, h * 0.42, 0, 0, Math.PI); g.fill();
        g.beginPath(); g.ellipse(cx, y + h * 0.55, s * 0.18, h * 0.17, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(cx, y + h * 0.64, s * 0.21, h * 0.13, 0, 0, Math.PI); g.fill();   // hair
      }
      g.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < w * h * 6; k++) g.fillRect(x + rnd() * w, y + rnd() * h, 0.05, 0.05);
    });
  };
  // a gig poster: one of five looks, with an invented band name. bg() fills its backing (batched into one cut layer
  // per wall), ink() prints on it (batched into one flat pass).
  const LOOKS = [
    [C.burgundy, C.cream, C.mustard], [C.mustard, C.ink, C.burgundy], [C.ink, C.cream, C.orange],
    [C.cream, C.ink, C.burgundy], [C.green, C.cream, C.pink], [C.blue, C.cream, C.ink], [C.orange, C.ink, C.cream],
  ];
  const poster = {
    bg(g, { x, y, w, h, k }) { g.fillStyle = LOOKS[k % LOOKS.length][0]; g.fillRect(x, y, w, h); },
    ink(g, P, { x, y, w, h, k }) {
      const name = BANDS[k % BANDS.length], line = LINES[(k * 3) % LINES.length];
      const [bg, fg, acc] = LOOKS[k % LOOKS.length], s = Math.min(w, h);
      switch (k % 5) {
        case 0:   // title over a band photo
          band(P, x + w * 0.08, y + h * 0.28, w * 0.84, h * 0.48, 3);
          txt(g, P, name, x + w / 2, y + h * 0.86, s * 0.13, { font: SERIF, weight: 800, color: fg, maxW: w * 0.9 });
          txt(g, P, line, x + w / 2, y + h * 0.15, s * 0.08, { color: acc, maxW: w * 0.85 });
          break;
        case 1:   // a big sun
          g.fillStyle = acc; g.beginPath(); g.arc(x + w / 2, y + h * 0.55, s * 0.3, 0, 7); g.fill();
          g.fillStyle = bg; for (let i = 0; i < 4; i++) g.fillRect(x + w * 0.1, y + h * 0.4 + i * s * 0.09, w * 0.8, s * 0.03);
          txt(g, P, name, x + w / 2, y + h * 0.17, s * 0.12, { font: SERIF, weight: 800, italic: true, color: fg, maxW: w * 0.9 });
          txt(g, P, line, x + w / 2, y + h * 0.07, s * 0.07, { color: fg, maxW: w * 0.85 });
          break;
        case 2:   // stacked type
          name.split(' ').slice(-2).forEach((word, i) => txt(g, P, word, x + w / 2, y + h * (0.72 - i * 0.22), s * 0.2, { font: SANS, weight: 800, color: i ? acc : fg, maxW: w * 0.92 }));
          txt(g, P, line, x + w / 2, y + h * 0.16, s * 0.08, { color: fg, maxW: w * 0.85 });
          break;
        case 3:   // a newspaper clipping
          txt(g, P, name, x + w * 0.08, y + h * 0.88, s * 0.11, { font: SERIF, weight: 800, color: C.ink, align: 'left', maxW: w * 0.85 });
          g.fillStyle = 'rgba(42,23,18,0.45)';
          for (let c = 0; c < 2; c++) for (let i = 0; i < 8; i++) g.fillRect(x + w * (0.08 + c * 0.46), y + h * (0.74 - i * 0.08), w * 0.36, s * 0.025);
          break;
        default:  // a big initial in a ring
          g.strokeStyle = acc; g.lineWidth = s * 0.05; g.beginPath(); g.arc(x + w / 2, y + h * 0.55, s * 0.3, 0, 7); g.stroke();
          txt(g, P, name.replace('THE ', '')[0], x + w / 2, y + h * 0.55, s * 0.38, { font: SERIF, weight: 800, italic: true, color: acc });
          txt(g, P, name, x + w / 2, y + h * 0.13, s * 0.09, { color: fg, maxW: w * 0.9 });
      }
    },
  };
  // a record pinned flat: backing and printing, as above
  const record = {
    bg(g, { x, y, w, h }) { const r = Math.min(w, h) * 0.46; g.fillStyle = '#121010'; g.beginPath(); g.arc(x + w / 2, y + h / 2, r, 0, 7); g.fill(); },
    ink(g, P, { x, y, w, h, k }) {
      const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * 0.46;
      g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 0.03; for (let q = 0.42; q < 0.97; q += 0.07) { g.beginPath(); g.arc(cx, cy, r * q, 0, 7); g.stroke(); }
      g.fillStyle = [C.orange, C.burgundy, C.mustard, C.cream][k % 4]; g.beginPath(); g.arc(cx, cy, r * 0.34, 0, 7); g.fill();
      g.fillStyle = '#121010'; g.beginPath(); g.arc(cx, cy, r * 0.04, 0, 7); g.fill();
    },
  };
  // a vertical film strip with frames
  const film = {
    bg(g, { x, y, w, h }) { g.fillStyle = '#1a1414'; g.fillRect(x, y, w, h); },
    ink(g, P, { x, y, w, h }) {
      const fw = w - 0.8, fh = fw * 0.8, n = Math.floor((h - 0.3) / (fh + 0.25));
      for (let i = 0; i < n; i++) band(P, x + 0.4, y + 0.25 + i * (fh + 0.25), fw, fh, 2, '#2a2523', '#d8d0c2');
      g.fillStyle = '#f1e8d6'; for (let q = 0; q < h / 0.4 - 1; q++) { g.fillRect(x + 0.1, y + 0.1 + q * 0.4, 0.18, 0.2); g.fillRect(x + w - 0.28, y + 0.1 + q * 0.4, 0.18, 0.2); }
    },
  };

  // ---- the printed ground: black-and-cream checkered tiles -----------------------------------------------------------
  H.printGround(({ g, ppu, X, Z, rnd: r }) => {
    const T = 3.4;
    for (let i = -27; i < 27; i++) for (let j = -14; j < 14; j++) {
      g.fillStyle = (i + j) & 1 ? C.tileDark : C.tileLight;
      g.fillRect(X(i * T), Z(j * T), T * ppu + 1, T * ppu + 1);
    }
    // grout and scuffs
    g.strokeStyle = 'rgba(120,105,90,0.35)'; g.lineWidth = 0.04 * ppu;
    for (let i = -27; i <= 27; i++) { g.beginPath(); g.moveTo(X(i * T), Z(-45)); g.lineTo(X(i * T), Z(45)); g.stroke(); }
    for (let j = -14; j <= 14; j++) { g.beginPath(); g.moveTo(X(-90), Z(j * T)); g.lineTo(X(90), Z(j * T)); g.stroke(); }
    for (let k = 0; k < 2600; k++) {
      const x = -90 + r() * 180, z = -45 + r() * 90;
      g.fillStyle = r() < 0.5 ? 'rgba(255,248,235,0.07)' : 'rgba(30,20,15,0.08)';
      g.beginPath(); g.ellipse(X(x), Z(z), (0.3 + r() * 1.4) * ppu, (0.05 + r() * 0.2) * ppu, r() * 3, 0, 7); g.fill();
    }
    // a warm pool of light under the booth and the lamp
    for (const [x, z, rad, a] of [[3, -2, 16, 0.16], [24, -6, 9, 0.12]]) {
      const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad * ppu);
      gr.addColorStop(0, `rgba(255,200,130,${a})`); gr.addColorStop(1, 'rgba(255,200,130,0)');
      g.fillStyle = gr; g.fillRect(X(x - rad), Z(z - rad), 2 * rad * ppu, 2 * rad * ppu);
    }
    // the zebra rug: a hide shape with wavy stripes
    const hide = new Path2D();
    const cx = X(19), cz = Z(1.5), rx = 7.2 * ppu, rz = 4.2 * ppu;
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2, wob = 1 + 0.13 * Math.sin(a * 4) + 0.07 * Math.sin(a * 9 + 1);
      const px = cx + Math.cos(a) * rx * wob, pz = cz + Math.sin(a) * rz * wob;
      i ? hide.lineTo(px, pz) : hide.moveTo(px, pz);
    }
    hide.closePath();
    g.save(); g.shadowColor = 'rgba(20,10,5,0.35)'; g.shadowBlur = 0.3 * ppu; g.shadowOffsetY = 0.1 * ppu;
    g.fillStyle = '#f3ecdf'; g.fill(hide); g.restore();
    g.save(); g.clip(hide); g.fillStyle = '#161211';
    for (let s = -9; s < 9; s++) {
      g.beginPath();
      const x0 = cx + s * 0.85 * ppu;
      for (let t = 0; t <= 20; t++) { const zz = cz - rz * 1.3 + (t / 20) * rz * 2.6; g.lineTo(x0 + Math.sin(t * 0.7 + s) * 0.35 * ppu, zz); }
      for (let t = 20; t >= 0; t--) { const zz = cz - rz * 1.3 + (t / 20) * rz * 2.6; g.lineTo(x0 + (0.32 + 0.12 * Math.sin(t + s)) * ppu + Math.sin(t * 0.7 + s) * 0.35 * ppu, zz); }
      g.closePath(); g.fill();
    }
    g.restore();
    // a flyer on the floor
    g.save(); g.translate(X(-7), Z(7.5)); g.rotate(-0.3); g.fillStyle = C.mustard; g.fillRect(-1.1 * ppu, -1.5 * ppu, 2.2 * ppu, 3.0 * ppu);
    g.fillStyle = C.burgundy; g.beginPath(); g.arc(0, -0.2 * ppu, 0.6 * ppu, 0, 7); g.fill(); g.restore();
  });

  // ---- the back wall: three staggered collage panels ---------------------------------------------------------------
  const WALL_H = 48;
  // aged paper, then posters packed in rows from y0 to y1 (records and film strips among them), leaving `gaps` free
  const collage = (w, seed, { y0 = 1.6, y1 = 31, gaps = [] } = {}) => (P) => {
    const r = P2.rng(seed);
    P.gradient(shade(C.paper, 0.02), shade(C.paper, -0.08), 0.3); P.felt(0.25);
    P.draw((g) => { for (let i = 0; i < w * 8; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,90,60,0.08)' : 'rgba(255,255,255,0.12)'; g.fillRect(-w / 2 + r() * w, r() * WALL_H, 0.5 + r() * 3, 0.4 + r() * 2.5); } });
    const free = (x, y, ww, hh) => !gaps.some(([gx, gy, gw, gh]) => x < gx + gw && x + ww > gx && y < gy + gh && y + hh > gy);
    const items = [];
    let k = seed;
    for (let y = y0; y < y1;) {
      const rowH = 3.6 + r() * 2.4;
      for (let x = -w / 2 + 0.3; x < w / 2 - 1.5;) {
        const pw = Math.min(2.6 + r() * 2.6, w / 2 - x - 0.2), ph = rowH * (0.8 + r() * 0.25);
        const it = { x: x + r() * 0.3, y: y + r() * 0.4, w: pw, h: ph, k: k++ };
        const roll = r();
        it.kind = roll < 0.1 && pw > 2.4 ? record : roll < 0.16 ? film : poster;
        if (it.kind === film) it.w = 2.1;
        if (free(it.x, it.y, it.w, it.h)) items.push(it);
        x += it.w + 0.15 + r() * 0.2;
      }
      y += rowH + 0.1;
    }
    P.layer((g) => items.forEach((it) => it.kind.bg(g, it)), '#000', { depth: 0.35, lip: 0.4 });
    P.draw((g) => items.forEach((it) => { g.save(); it.kind.ink(g, P, it); g.restore(); }));
    P.layer(rectPath(-w / 2, 0, w, 1.4), C.creamDark, { depth: 0.5 });   // skirting
    P.innerShade('#3a1d12', { alpha: 0.2, blurPx: 14 });
  };

  // left panel: dense posters, a string of bulbs
  const left = popup(P2.shape.rect(26, WALL_H), (P) => {
    collage(26, 3)(P);
    bulbString(P, -13, 21.4, 13, 20.6, 13, 1.3);
  }, { x: -24, z: -14, yaw: 0, res: 0.8 });
  lit(left);

  // the middle, behind the booth
  const middle = popup(P2.shape.rect(22, WALL_H), (P) => {
    collage(22, 5, { y0: 14 })(P);
    bulbString(P, -11, 20.6, 11, 21.2, 11, 1.0);
  }, { x: 0, z: -15.2, yaw: 0, res: 0.6 });
  lit(middle);
  for (const [x, z, w, s] of [[-55, -14.6, 36, 7], [57, -14.8, 34, 9]]) popup(P2.shape.rect(w, WALL_H), collage(w, s), { x, z, yaw: 0, effects: 0, res: 0.4 });

  // right panel: the glowing ON AIR sign, a shelf of framed photos, posters around them
  const SIGN = { x: -8.2, y: 16.6, w: 8.4, h: 3.4 }, SHELF = { x: 2.5, y: 10.5, w: 8.5 };
  const right = popup(P2.shape.rect(30, WALL_H), (P) => {
    collage(30, 11, { gaps: [[SIGN.x - 0.6, SIGN.y - 0.6, SIGN.w + 1.2, SIGN.h + 1.2], [SHELF.x - 0.4, SHELF.y - 0.3, SHELF.w + 0.8, 4.6]] })(P);
    // ON AIR: a black box with a glowing orange-red face
    P.layer(roundPath(SIGN.x, SIGN.y, SIGN.w, SIGN.h, 0.3), '#1c1513', { depth: 1.0, rim: 0.4 });
    const face = roundPath(SIGN.x + 0.35, SIGN.y + 0.35, SIGN.w - 0.7, SIGN.h - 0.7, 0.2);
    P.layer(face, '#ff7a45', { depth: 0.3 }); neon(P, face, C.orange);
    P.text('ON AIR', SIGN.x + SIGN.w / 2, SIGN.y + SIGN.h / 2, { size: 2.0, font: SANS, weight: 800, color: '#fff3e6' });
    // the shelf with four framed photos
    P.layer(rectPath(SHELF.x, SHELF.y, SHELF.w, 0.45), C.woodDark, { depth: 0.8 });
    for (let i = 0; i < 4; i++) {
      const fx = SHELF.x + 0.3 + i * 2.05, fw = 1.75, fh = 2.3 + (i % 2) * 0.5;
      P.layer(rectPath(fx, SHELF.y + 0.45, fw, fh), [C.woodDark, C.brass, '#1a1414', C.burgundy][i], { depth: 0.6 });
      band(P, fx + 0.2, SHELF.y + 0.65, fw - 0.4, fh - 0.4, 1 + (i % 2));
    }
    vinyl(P, 11.5, 5.5, 2.0, C.orange);
    bulbString(P, 1.2, 21.6, 15, 20.6, 8, 0.9);
  }, { x: 25, z: -14.2, yaw: 0, res: 0.8 });
  lit(right);

  // ---- the booth: a burgundy wood prism fold with brass corners and a cut opening ------------------------------------
  const BW = 11.4, BD = 7.6, BH = 17, bev = 1.0;
  const BX = 2.5, BZ = -4.2;
  const foot = [[-BW / 2 + bev, 0], [BW / 2 - bev, 0], [BW / 2, -bev], [BW / 2, -BD + bev], [BW / 2 - bev, -BD], [-BW / 2 + bev, -BD], [-BW / 2, -BD + bev], [-BW / 2, -bev]];
  const FRONT = BW - 2 * bev;
  const OPEN = { x0: 4.6, x1: 8.8, y0: 0.6, y1: 14.6 };
  const trims = (P, len) => {   // brass bands at the base and under the roof
    P.layer(rectPath(0, 0, len, 0.5), C.brass, { depth: 0.5, rim: 0.3 });
    P.layer(rectPath(0, 15.4, len, 0.4), C.brass, { depth: 0.5, rim: 0.3 });
  };
  // road-sign and cassette stickers for the side panels (shape units, a column ~5.6 wide)
  const signs = (P, len) => {
    const cx = len / 2;
    P.layer(octPath(cx - 0.9, 12.6, 1.1), '#c4262e', { depth: 0.5, rim: 0.3 });
    P.text('STOP', cx - 0.9, 12.6, { size: 0.55, font: SANS, weight: 800, color: '#ffffff' });
    P.layer(rectPath(cx - 1.9, 9.6, 3.0, 1.0), '#ffffff', { depth: 0.5 });
    P.layer((g) => { g.fillRect(cx - 1.75, 9.75, 2.7, 0.7); }, '#111111', { depth: 0.1, lip: 0 });
    P.text('ONE WAY →', cx - 0.4, 10.1, { size: 0.42, font: SANS, weight: 800, color: '#ffffff' });
    P.layer(polyPath([[cx + 1.4, 8.6], [cx + 2.4, 7.6], [cx + 1.4, 6.6], [cx + 0.4, 7.6]]), '#f2c230', { depth: 0.5 });
    P.text('DEAD', cx + 1.4, 7.85, { size: 0.3, font: SANS, weight: 800, color: '#111' }); P.text('END', cx + 1.4, 7.4, { size: 0.3, font: SANS, weight: 800, color: '#111' });
    P.layer(roundPath(cx - 2.2, 5.9, 1.6, 2.1, 0.15), '#ffffff', { depth: 0.5 });
    P.text('SPEED', cx - 1.4, 7.6, { size: 0.24, font: SANS, weight: 800, color: '#111' }); P.text('30', cx - 1.4, 6.7, { size: 0.8, font: SANS, weight: 800, color: '#111' });
    P.layer(polyPath([[cx - 0.2, 4.9], [cx + 1.5, 4.9], [cx + 1.6, 3.6], [cx + 0.65, 2.7], [cx - 0.3, 3.6]]), '#ffffff', { depth: 0.5 });
    P.text('66', cx + 0.65, 3.9, { size: 0.7, font: SANS, weight: 800, color: '#111' });
    P.layer(heartPath(cx - 1.6, 3.6, 0.55), C.pink, { depth: 0.4 });
    P.layer(starPath(cx + 2.0, 13.8, 0.5, 0.3), '#d9dde6', { depth: 0.4 });
    P.layer(starPath(cx - 2.2, 1.6, 0.4, 0.1), '#d9dde6', { depth: 0.4 });
    P.layer(roundPath(cx + 0.1, 1.0, 2.2, 1.4, 0.15), '#e9e1d0', { depth: 0.5 });   // a cassette
    P.layer((g) => { g.fillRect(cx + 0.35, 1.25, 1.7, 0.55); }, C.mustard, { depth: 0.1, lip: 0 });
    P.layer((g) => { g.beginPath(); g.arc(cx + 0.75, 1.55, 0.17, 0, 7); g.arc(cx + 1.65, 1.55, 0.17, 0, 7); g.fill(); }, '#2a1712', { depth: 0.1, lip: 0 });
  };
  const boothFront = (P) => {
    wood(0, FRONT, BH, C.burgundy, 4)(P);
    trims(P, FRONT);
    // the ENTER placard: a brass frame round a burgundy panel
    P.layer(roundPath(0.6, 9.2, 3.4, 3.6, 0.2), C.brass, { depth: 0.9, rim: 0.4 });
    P.layer(roundPath(0.85, 9.45, 2.9, 3.1, 0.12), C.burgundyDark, { depth: 0.3 });
    P.draw((g) => { g.strokeStyle = C.brassLight; g.lineWidth = 0.05; g.strokeRect(1.05, 9.65, 2.5, 2.7); });
    P.text('ENTER', 2.3, 11.0, { size: 0.62, font: SERIF, weight: 700, color: C.brassLight });
    // an 8-ball sticker, the coin slot and the print slot with a strip
    P.layer(circlePath(1.1, 8.0, 0.45), '#111', { depth: 0.4 });
    P.layer(circlePath(1.1, 8.0, 0.2), '#ffffff', { depth: 0.1, lip: 0 });
    P.text('8', 1.1, 8.0, { size: 0.24, font: SANS, weight: 800, color: '#111' });
    P.layer(roundPath(1.4, 5.6, 2.2, 1.5, 0.15), C.brass, { depth: 0.8, rim: 0.4 });
    P.layer(rectPath(2.35, 5.95, 0.25, 0.85), '#2a1712', { depth: 0.2, lip: 0 });
    P.layer(roundPath(0.8, 3.2, 3.0, 1.3, 0.2), C.brass, { depth: 0.8 });
    P.layer(rectPath(1.05, 3.8, 2.5, 0.3), '#1a0d0b', { depth: 0.3, lip: 0.2 });
    P.layer(rectPath(1.7, 1.6, 1.3, 2.4), '#f6efe2', { depth: 0.5 });
    P.draw((g) => { for (let i = 0; i < 3; i++) band(P, 1.82, 1.75 + i * 0.72, 1.06, 0.6, 2, '#2a2523', '#cfc6b6'); });
    P.layer(starPath(3.7, 13.9, 0.45, 0.2), '#d9dde6', { depth: 0.4 });
  };
  const boothSide = (len, withSigns) => (P) => { wood(0, len, BH, C.burgundy, Math.round(len * 7))(P); trims(P, len); if (withSigns) signs(P, len); };
  const side = boothSide(BD - 2 * bev, true), back = boothSide(FRONT, false);
  const corner = (P) => { brass(0, Math.SQRT2 * bev, BH)(P); P.innerShade('#4a3110', { alpha: 0.25, blurPx: 8 }); };
  const boothNode = prismFold(foot, {
    paper: H.paper, h: BH, roof: 'flat',
    paints: { wall: [boothFront, corner, side, corner, back, corner, side, corner], roof: wood(-BW / 2, BW / 2, BD, C.burgundyDark, 9) },
    holes: { 0: [[[OPEN.x0, OPEN.y0], [OPEN.x1, OPEN.y0], [OPEN.x1, OPEN.y1], [OPEN.x0, OPEN.y1]]] },
    print: H.cardOpts(BX, BZ),
  });
  const booth = popup(null, null, { node: boothNode, x: BX, z: BZ, height: BH });
  const openX = BX - FRONT / 2 + (OPEN.x0 + OPEN.x1) / 2;

  // the interior: dark wood, a lens and a small warm light
  const interior = popup(P2.shape.rect(5.6, 14.4), (P) => {
    P.gradient('#3a2218', '#1e110c', 0);
    P.layer(roundPath(-1.4, 6.4, 2.8, 2.1, 0.25), '#0f0a09', { depth: 0.6 });
    P.layer(circlePath(0, 9.6, 0.55), '#2a2523', { depth: 0.4, rim: 0.4 });
    const lamp = roundPath(-1.6, 11.4, 3.2, 0.5, 0.25); P.layer(lamp, '#ffe2a8', { depth: 0.3 }); neon(P, lamp, '#ffc46b');
    P.layer(rectPath(-2.6, 3.0, 5.2, 0.9), '#2c1a12', { depth: 0.6 });
  }, { x: openX - 0.4, z: BZ - BD + 1.2, yaw: 0, order: booth.order + 0.5 });
  lit(interior, 0.7);

  // the red velvet curtain: two cards with deep pleats; it folds away on Enter
  const curtainPts = (w, h) => [[-w / 2, 0.25], [w / 2, 0.15], [w / 2, h], [-w / 2, h]];
  const velvet = (k) => (P) => {
    P.gradient(shade(C.velvet, 0.04 + k), shade(C.velvet, -0.22 + k), 0);
    P.layer((g) => { for (let i = -3; i <= 3; i++) g.fillRect(i * 0.62 - 0.12, 0, 0.24, 14); }, shade(C.velvet, 0.18 + k), { depth: 0.3, lip: 0.5, shadow: 0.6 });
    P.layer((g) => { for (let i = -3; i <= 3; i++) g.fillRect(i * 0.62 + 0.16, 0, 0.14, 14); }, 'rgba(30,0,6,0.45)', { depth: 0.2, lip: 0, shadow: 0.3 });
    P.felt(0.5);
  };
  const curtainBack = popup(curtainPts(2.6, 13.8), velvet(-0.08), { x: openX + 1.1, z: BZ - 0.9, yaw: 0, order: booth.order + 0.7 });
  const curtain = popup(curtainPts(2.4, 13.9), velvet(0), { x: openX + 0.75, z: BZ - 0.55, yaw: 0, order: booth.order + 0.6 });

  // the marquee on the roof: a burgundy plate in a brass frame, "PHOTOBOOTH" in cream, bulbs all round
  const sign = popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -5.4, 0.8, 10.8, 3.8, 0.5); P2.draw2.rect(g, -0.5, 0, 1, 1); }, { w: 11.4, h: 4.8 }), (P) => {
    P.fill(C.brass);
    P.layer(roundPath(-5.0, 1.15, 10.0, 3.1, 0.35), C.burgundyDark, { depth: 0.6, rim: 0.4 });
    P.text('PHOTOBOOTH', 0, 2.72, { size: 1.25, font: SERIF, weight: 800, color: '#fff1d6' });
    const bulbs = new Path2D();
    for (let i = 0; i < 18; i++) { const x = -4.7 + i * (9.4 / 17); for (const y of [1.45, 3.95]) { bulbs.moveTo(x + 0.17, y); bulbs.arc(x, y, 0.17, 0, 7); } }
    for (const x of [-4.7, 4.7]) for (const y of [2.28, 3.1]) { bulbs.moveTo(x + 0.17, y); bulbs.arc(x, y, 0.17, 0, 7); }
    P.layer(bulbs, '#fff0c8', { depth: 0.3, lip: 0.5 }); neon(P, bulbs, '#ffd27a');
    neon(P, rectPath(-3.9, 2.25, 7.8, 0.95), '#7a2a1a');   // a little warm spill on the lettering
  }, { parent: boothNode.userData.top, x: -0.6, z: -2.6, order: booth.order + 0.8 });
  lit(sign);
  // the small ON AIR box beside it
  const onAir = popup(P2.shape.roundedRect(2.6, 1.2, 0.15), (P) => {
    P.fill('#1c1513');
    const f = roundPath(-1.15, 0.15, 2.3, 0.9, 0.1); P.layer(f, '#ff7a45', { depth: 0.2 }); neon(P, f, C.orange);
    P.text('ON AIR', 0, 0.6, { size: 0.5, font: SANS, weight: 800, color: '#fff3e6' });
  }, { parent: boothNode.userData.top, x: 4.4, z: -0.9, order: booth.order + 0.85 });
  lit(onAir);

  // ---- props ---------------------------------------------------------------------------------------------------------
  // a sunburst electric guitar on a stand, left
  popup(P2.fromDrawing((g) => {
    g.beginPath(); g.ellipse(0, 2.2, 1.9, 2.0, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 4.6, 1.45, 1.5, 0, 0, 7); g.fill();
    P2.draw2.rect(g, -0.3, 4.5, 0.6, 6.4); P2.draw2.rect(g, -0.5, 10.6, 1.0, 1.6, 0.25);
    P2.draw2.poly(g, [[-1.4, 0], [1.4, 0], [0.2, 1.0], [-0.2, 1.0]]);
  }, { w: 4.2, h: 12.4 }), (P) => {
    P.fill('#2a1712');
    const body = new Path2D(); body.ellipse(0, 2.2, 1.85, 1.95, 0, 0, 7); body.moveTo(1.4, 4.6); body.ellipse(0, 4.6, 1.4, 1.45, 0, 0, 7);
    P.layer((g) => {
      const gr = g.createRadialGradient(0, 3.0, 0.2, 0, 3.0, 2.6); gr.addColorStop(0, '#f0a640'); gr.addColorStop(0.55, '#b3471c'); gr.addColorStop(1, '#2a0f08');
      g.fillStyle = gr; g.fill(body);
    }, '#000', { depth: 0.5, rim: 0.3 });
    P.layer((g) => { g.beginPath(); g.ellipse(0.55, 2.0, 0.7, 1.1, -0.3, 0, 7); g.fill(); }, '#f4ecdc', { depth: 0.2 });
    P.layer(rectPath(-0.6, 3.0, 1.2, 0.3), '#d9dde6', { depth: 0.2 }); P.layer(rectPath(-0.6, 3.9, 1.2, 0.3), '#d9dde6', { depth: 0.2 });
    P.layer(rectPath(-0.27, 4.6, 0.54, 6.2), '#5a3018', { depth: 0.3 });
    P.layer(roundPath(-0.45, 10.7, 0.9, 1.4, 0.2), '#2a1712', { depth: 0.3 });
    P.draw((g) => { g.strokeStyle = 'rgba(240,235,220,0.8)'; g.lineWidth = 0.025; for (let i = 0; i < 6; i++) { const x = -0.18 + i * 0.07; g.beginPath(); g.moveTo(x, 1.4); g.lineTo(x, 10.9); g.stroke(); } });
  }, { x: -15.5, z: -10.2, yaw: 0.1 });

  // an amp: a black prism with a cloth grille and brass knobs
  const ampNode = prismFold([[-2.4, 0], [2.4, 0], [2.4, -2.6], [-2.4, -2.6]], { paper: H.paper, h: 4.6, roof: 'flat',
    paints: {
      wall: (P) => {
        P.gradient('#262120', '#141110', 0); P.felt(0.4);
        P.layer(roundPath(0.35, 0.4, 4.1, 3.1, 0.2), '#5a4a3a', { depth: 0.6 });
        P.draw((g) => { g.strokeStyle = 'rgba(30,22,16,0.5)'; g.lineWidth = 0.04; for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(0.35 + i * 0.14, 0.4); g.lineTo(0.35 + i * 0.14, 3.5); g.stroke(); } });
        P.layer((g) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0.9 + i * 0.75, 4.05, 0.17, 0, 7); g.fill(); } }, C.brass, { depth: 0.4 });
        P.text('Digibooth', 3.6, 0.95, { size: 0.32, font: SERIF, italic: true, weight: 600, color: '#e7c77a' });
      },
      roof: (P) => { P.gradient('#2a2523', '#161312', 0); P.layer(roundPath(-1.6, -1.5, 3.2, 0.4, 0.2), '#3a3330', { depth: 0.5 }); },
    },
    print: H.cardOpts(-12, -5.5) });
  popup(null, null, { node: ampNode, x: -12, z: -5.5, height: 4.6 });

  // a record crate: wooden slats with sleeves sticking up
  const crateNode = prismFold([[-2.2, 0], [2.2, 0], [2.2, -3], [-2.2, -3]], { paper: H.paper, h: 2.8, roof: 'flat',
    paints: {
      wall: (P) => { P.gradient('#a97a4d', '#7a5232', 0); P.layer((g) => { for (let i = 0; i < 3; i++) g.fillRect(-1, 0.2 + i * 0.9, 20, 0.08); }, '#5a3a20', { depth: 0.2, lip: 0 }); },
      roof: (P) => P.fill('#3a2416'),
    },
    print: H.cardOpts(-20.5, -7.5) });
  const crate = popup(null, null, { node: crateNode, x: -20.5, z: -7.5, height: 2.8 });
  [C.orange, C.cream, C.green, C.burgundy, C.mustard, C.blue].forEach((c, i) => {
    popup(P2.shape.rect(3.6, 3.4), (P) => {
      P.fill(c);
      P.draw((g) => {
        if (i % 3 === 0) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(0, 1.9, 1.1, 0, 7); g.fill(); }
        else if (i % 3 === 1) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-1.5, 2.6, 3, 0.4); }
        else band(P, -1.3, 0.8, 2.6, 2.0, 2);
      });
      P.text(BANDS[(i * 5) % BANDS.length].replace('THE ', ''), 0, 0.45, { size: 0.32, font: SANS, weight: 800, color: i === 1 ? C.ink : '#fff7ea', maxWidth: 3.2 });
    }, { parent: crateNode.userData.top, x: 0, z: -0.5 - i * 0.4, order: crate.order + 0.4 + i * 0.01 });
  });

  // the mustard corduroy armchair, right
  const cord = (base) => (P) => { P.gradient(shade(base, 0.08), shade(base, -0.15), 0.1); P.draw((g) => { g.strokeStyle = 'rgba(80,50,10,0.25)'; g.lineWidth = 0.08; for (let x = -10; x < 10; x += 0.32) { g.beginPath(); g.moveTo(x, -1); g.lineTo(x, 12); g.stroke(); } }); P.innerShade('#3a240a', { alpha: 0.3, blurPx: 10 }); };
  const seatNode = prismFold([[-3.4, 0], [3.4, 0], [3.4, -5], [-3.4, -5]], { paper: H.paper, h: 2.8, roof: 'flat',
    paints: { wall: cord(C.mustard), roof: cord(shade(C.mustard, 0.06)) }, print: H.cardOpts(17, -8.2) });
  const seat = popup(null, null, { node: seatNode, x: 17, z: -8.2, height: 2.8 });
  popup(P2.shape.roundedRect(6.8, 6.4, 1.0), cord(C.mustard), { x: 17, z: -12.8, yaw: 0 });
  for (const ax of [13.2, 20.8]) {
    const armNode = prismFold([[-0.6, 0], [0.6, 0], [0.6, -5], [-0.6, -5]], { paper: H.paper, h: 4.0, roof: 'flat', paints: { wall: cord(shade(C.mustard, -0.05)), roof: cord(C.mustard) }, print: H.cardOpts(ax, -8.2) });
    popup(null, null, { node: armNode, x: ax, z: -8.2, height: 4.0 });
  }
  popup(P2.shape.roundedRect(4.2, 2.4, 0.8), (P) => { P.fill(shade(C.burgundy, 0.1)); P.felt(0.6); }, { parent: seatNode.userData.top, x: 0.6, z: -4.2, order: seat.order + 0.4 });

  // the side table with a record player and a glowing lava lamp
  const tableNode = prismFold([[-2.4, 0], [2.4, 0], [2.4, -3.4], [-2.4, -3.4]], { paper: H.paper, h: 4.4, roof: 'flat',
    paints: {
      wall: (P) => { P.gradient(C.wood, C.woodDark, 0.2); P.layer(roundPath(0.4, 1.6, 4.0, 1.6, 0.15), shade(C.wood, 0.08), { depth: 0.6 }); P.layer(circlePath(2.4, 2.4, 0.15), C.brass, { depth: 0.3 }); },
      roof: (P) => P.gradient(shade(C.wood, 0.1), C.wood, 0.3),
    },
    print: H.cardOpts(25, -8.6) });
  const table = popup(null, null, { node: tableNode, x: 25, z: -8.6, height: 4.4 });
  popup(P2.shape.roundedRect(3.8, 2.0, 0.2), (P) => {   // the record player: a wooden plinth, a spinning record, a tonearm
    P.gradient('#9a6a40', '#6a4426', 0);
    P.layer(rectPath(-1.9, 0, 3.8, 0.55), '#2a1a12', { depth: 0.3 });
    P.layer((g) => { g.beginPath(); g.ellipse(-0.35, 1.25, 1.35, 0.55, 0, 0, 7); g.fill(); }, '#141010', { depth: 0.5 });
    P.layer((g) => { g.beginPath(); g.ellipse(-0.35, 1.25, 0.42, 0.17, 0, 0, 7); g.fill(); }, C.orange, { depth: 0.2, lip: 0 });
    P.layer((g) => { g.lineWidth = 0.1; g.lineCap = 'round'; g.strokeStyle = '#d9dde6'; g.beginPath(); g.moveTo(1.5, 1.7); g.lineTo(1.2, 0.9); g.lineTo(0.5, 1.1); g.stroke(); }, '#d9dde6', { depth: 0.3, lip: 0.4 });
    P.layer(circlePath(1.5, 1.7, 0.2), '#bfc4cc', { depth: 0.3 });
  }, { parent: tableNode.userData.top, x: -0.4, z: -1.9, order: table.order + 0.5 });
  const lava = popup(P2.fromDrawing((g) => { P2.draw2.poly(g, [[-0.9, 0], [0.9, 0], [0.4, 1.4], [0.8, 5.0], [0.45, 5.8], [-0.45, 5.8], [-0.8, 5.0], [-0.4, 1.4]]); }, { w: 2.0, h: 6.0 }), (P) => {
    P.fill('#3a3330');
    const glass = polyPath([[0.4, 1.4], [0.75, 4.9], [0.42, 5.7], [-0.42, 5.7], [-0.75, 4.9], [-0.4, 1.4]]);
    P.layer(glass, '#ff9a5a', { depth: 0.3 });
    const blobs = new Path2D(); for (const [x, y, rx, ry] of [[0, 2.2, 0.3, 0.45], [0.12, 3.5, 0.28, 0.5], [-0.12, 4.8, 0.3, 0.38]]) { blobs.moveTo(x + rx, y); blobs.ellipse(x, y, rx, ry, 0, 0, 7); }
    P.layer(blobs, '#d42a1a', { depth: 0.3 }); neon(P, glass, '#ff8a3a'); neon(P, blobs, '#ff3a1a');
    P.layer((g) => { g.beginPath(); g.moveTo(-0.9, 0); g.lineTo(0.9, 0); g.lineTo(0.4, 1.4); g.lineTo(-0.4, 1.4); g.closePath(); g.fill(); }, '#c39a45', { depth: 0.5, rim: 0.3 });
  }, { parent: tableNode.userData.top, x: 1.7, z: -0.7, order: table.order + 0.6 });
  lit(lava);

  // records leaning on the right wall
  [[30.5, -12.4, 0.12, C.burgundy], [31.4, -12.0, -0.08, C.cream], [32.2, -11.7, 0.05, C.green]].forEach(([x, z, yaw, c], i) => {
    popup(P2.shape.rect(4.0, 4.0), (P) => {
      P.fill(c);
      if (i === 1) band(P, -1.6, 0.8, 3.2, 2.6, 3); else vinyl(P, 0.3, 2.1, 1.4, i ? C.mustard : C.orange);
      P.text(BANDS[(i * 7 + 3) % BANDS.length], 0, 0.45, { size: 0.3, font: SANS, weight: 800, color: i === 1 ? C.ink : '#fff7ea', maxWidth: 3.6 });
    }, { x, z, yaw });
  });

  // at the front: a big Digibooth strip in a burgundy film border, and a cassette standing up
  popup(P2.shape.rect(3.4, 11.6), (P) => {
    P.fill('#f6efe2');
    P.layer(rectPath(-1.7, 0, 3.4, 11.6), C.burgundy, { depth: 0.3 });
    P.draw((g) => { g.fillStyle = '#f6efe2'; for (let k = 0; k < 26; k++) { g.fillRect(-1.6, 0.3 + k * 0.43, 0.2, 0.22); g.fillRect(1.4, 0.3 + k * 0.43, 0.2, 0.22); } });
    for (let i = 0; i < 4; i++) { P.layer(rectPath(-1.15, 8.5 - i * 2.55, 2.3, 2.25), '#f6efe2', { depth: 0.2, lip: 0 }); band(P, -1.05, 8.6 - i * 2.55, 2.1, 2.05, 2, '#2a2523', '#d3cabb'); }
    P.text('Digibooth', 0, 0.55, { size: 0.5, font: SERIF, italic: true, weight: 600, color: '#f6efe2' });
  }, { x: -19, z: 5.5, yaw: 0.18 });
  popup(P2.shape.roundedRect(4.4, 2.8, 0.25), (P) => {
    P.fill('#e9e1d0');
    P.layer(roundPath(-1.9, 0.9, 3.8, 1.5, 0.15), C.mustard, { depth: 0.2 });
    P.layer(roundPath(-1.1, 1.15, 2.2, 0.75, 0.3), '#2a1712', { depth: 0.2 });
    P.layer((g) => { g.beginPath(); g.arc(-0.65, 1.52, 0.25, 0, 7); g.arc(0.65, 1.52, 0.25, 0, 7); g.fill(); }, '#f1e8d6', { depth: 0.2 });
    P.text('MIXTAPE \u201977', 0, 2.62, { size: 0.3, font: SANS, weight: 800, color: C.ink });
    P.layer(polyPath([[-1.3, 0], [1.3, 0], [1.0, 0.6], [-1.0, 0.6]]), '#cfc6b4', { depth: 0.3 });
  }, { x: 19, z: 7, yaw: -0.2 });

  // in front of the booth (fills the tall phone frame): a stack of records on the floor and a chrome star
  const stackNode = prismFold([[-2.1, 0], [2.1, 0], [2.1, -4.2], [-2.1, -4.2]], { paper: H.paper, h: 1.6, roof: 'flat',
    paints: {
      wall: (P) => { P.fill('#151212'); P.layer((g) => { [C.orange, C.cream, C.burgundy, C.mustard, C.green, C.blue].forEach((c, i) => { g.fillStyle = c; g.fillRect(-0.2, 0.05 + i * 0.26, 20, 0.2); }); }, '#000', { depth: 0.15, lip: 0.3 }); },
      roof: (P) => { P.fill(C.burgundy); vinyl(P, 0, -2.1, 1.7, C.orange); },
    },
    print: H.cardOpts(-3, 9.5) });
  popup(null, null, { node: stackNode, x: -3, z: 9.5, height: 1.6, yaw: 0.25 });
  popup(starPts(0, 2.2, 2.2, 0.48, 0), (P) => {
    P.draw((g) => { const gr = g.createLinearGradient(-2.2, 0, 2.2, 4.4); [[0, '#9aa3b5'], [0.35, '#ffffff'], [0.6, '#c9cfdb'], [1, '#7d8597']].forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(-3, -1, 6, 6); });
    P.innerShade('#4b5470', { alpha: 0.25, blurPx: 10 });
  }, { x: 10, z: 10.5, yaw: -0.3 });

  return {
    enter: [curtain, curtainBack],
    interactive: [booth, curtain, curtainBack, sign, onAir],
    layer: [booth, curtain, curtainBack, interior, sign, onAir],
  };
}
