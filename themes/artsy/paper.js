// A Little Artsy: the landing room as a pop-up paper diorama (docs/references/scrapbook.webp).
// The engine (js/paper/stage.js) creates the harness with settings() and calls build(H) to place the pieces.
// Design rules: docs/STYLE.md section 7. After changing anything printed here, re-bake: node tools/bake-paper.mjs artsy
//
// PAPER SPEC
// BRIEF    A romantic vintage scrapbook room: sage-green walls, an arched alcove with a stained-glass window, a window
//          seat and hanging plants, a carved cabinet with bud vases and candles, a mood wall of pinned notes, botanical
//          prints and polaroids with a burgundy fan and a bead garland, a writing desk with a fringed lamp, a floral
//          armchair, a red oriental rug on wooden boards. In the middle a patchwork booth (gingham, toile, florals,
//          sage) edged with lace, brass corners, a rose-crowned marquee and a burgundy velvet curtain tied with a bow.
// SUBJECT  The booth, slightly right of centre; the reader sees the marquee and the velvet curtain first.
// STOCK    matte card; fabrics are printed patterns, lace is a scalloped cut edge, brass is warm gold bands.
// PALETTE  cream #f4ecdc · sage #a3ad8f · deep sage #6f7d5f · burgundy #7a2233 · toile rose #d9a5a8 ·
//          brass #b8914a · wood #8a5a36 · lace white #fffaf0
// LIGHT    warm afternoon light from the window (left), a soft cool fill; glowing stained glass, candles, the lamp
//          and the marquee bulbs.
// LENS     fov 26, pitch 37, a band on the booth and the props, soft blur at the top and bottom.
// GROUND   warm wooden floorboards; a red oriental rug and an open scrapbook printed into the page.
// LAYOUT   back wall in three staggered panels (the alcove left, sage wall with frames behind the booth, the mood wall
//          right), booth centre right, cabinet + keepsake boxes + fig tree left, desk + paper basket + armchair right.
// TYPES    flat cards (walls, frames, notes, plants), prism folds (booth, cabinet, seat, desk, boxes, chair), glowing prints.
// SOUND    the kit's soft paper flaps, muted with the app's sound setting.
//
// Every note, label and book here is invented. No real books, brands or anyone's handwriting.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold } from 'papercraft/lib/paperkit-3d.js';

const C = {
  cream: '#f4ecdc', creamDark: '#e4d6bb', paper: '#f7f0e2', ink: '#2e221c', lace: '#fffaf0',
  sage: '#a3ad8f', sageLight: '#bcc4a9', sageDark: '#6f7d5f', leaf: '#5d7048', leafDark: '#3f5233',
  burgundy: '#7a2233', burgundyDark: '#521522', velvet: '#7d1a2b', rose: '#d9a5a8', roseDark: '#b9707a', pink: '#efc9c6',
  brass: '#b8914a', brassLight: '#e2c27f', brassDark: '#7e5f27', kraft: '#c49a6c',
  wood: '#8a5a36', woodLight: '#a8754a', woodDark: '#5a361d', rug: '#8e2a2a', rugDark: '#5a1a1c', navy: '#2f3a55',
};
const SERIF = "'Cormorant Garamond', Georgia, serif", SANS = "'Archivo', system-ui, sans-serif", HAND = "'Homemade Apple', cursive";
const { shade } = P2;

const NOTES = ['little things', 'keep this', 'sunday', 'for later', 'remember', 'xo', 'pressed in May', 'with love', 'today', 'hello'];
const BOOKS = ['Poems', 'Field Notes', 'Letters', 'Botany', 'Sketches', 'Recipes', 'Journal', 'Atlas'];

/** createHarness options. tall: a frame taller than wide; coarse: a touch screen (a lighter lens). */
export function settings({ tall = false, coarse = false } = {}) {
  return {
    ground: C.woodLight, stock: '#f7f0e2',
    bounds: { x0: -90, x1: 90, z0: -45, z1: 45 },
    view: { pitch: 37, dist: 68, fov: 26, target: [2, 8, -6.5], ...(tall ? { closer: 1.25, subjectY: -0.1 } : {}) },
    focus: [2, 5, -6], subject: [3, -6],
    light: { key: '#ffe6c2', keyIntensity: 2.7, keyDir: [-0.85, 0.95, 0.3], fill: '#d8e0ea', fillIntensity: 1.0, fillDir: [0.3, 0.55, 1.0],
             sky: '#f3ecd8', ground: '#8a6a52', skyIntensity: 0.55, leak: '#5a3424', shadowExtent: 45 },
    lens: { taps: coarse ? 24 : 40, ao: coarse ? 0.8 : 1.1, focusBand: 0.42, ramp: 0.34, maxBlur: 12, haze: '#efe6d2', hazeAmount: 0.12, aoTint: '#3a2a1c', shadowTint: '#2a1c12',
            tint: [1.02, 1.0, 0.96], saturation: 1.04, exposure: 0.9, contrast: 1.1, greenDesat: 0.05, vignette: 0.06 },
  };
}

/** Fonts the prints use (loaded before printing so live painting matches the bake). */
export const fonts = ['700 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"', '800 40px "Archivo"', '600 40px "Archivo"', '400 40px "Homemade Apple"'];

/** Places every piece. Returns what the engine animates and hit-tests. */
export function build(H) {
  const { popup } = H;
  const rnd = P2.rng(41);

  // ---- helpers ----------------------------------------------------------------------------------------------------
  const rectPath = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
  const roundPath = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const circlePath = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
  const ellPath = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p; };
  const polyPath = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  const archPath = (x, y, w, h) => { const p = new Path2D(); p.moveTo(x, y); p.lineTo(x, y + h - w / 2); p.arc(x + w / 2, y + h - w / 2, w / 2, Math.PI, 0, true); p.lineTo(x + w, y); p.closePath(); return p; };
  const heartPath = (cx, cy, s) => { const p = new Path2D(); p.moveTo(cx, cy - s); p.bezierCurveTo(cx - 1.6 * s, cy, cx - 0.9 * s, cy + 1.2 * s, cx, cy + 0.5 * s); p.bezierCurveTo(cx + 0.9 * s, cy + 1.2 * s, cx + 1.6 * s, cy, cx, cy - s); return p; };
  // upright text inside a P.draw function (y-up shape units), optionally turned
  const txt = (g, P, s, x, y, size, { font = SANS, weight = 700, italic = false, color = C.ink, align = 'center', rot = 0, maxW = null } = {}) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(1 / P.ppu, -1 / P.ppu);
    g.font = `${italic ? 'italic ' : ''}${weight} ${size * P.ppu}px ${font}`;
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    maxW ? g.fillText(s, 0, 0, maxW * P.ppu) : g.fillText(s, 0, 0);
    g.restore();
  };
  const neon = (P, path, color) => P.glow((g) => { g.fillStyle = color; g.fill(path); });
  const lit = (handle, k = 0.9) => handle.group.traverse((o) => { const ms = [].concat(o.material || []); for (const m of ms) if (m.emissiveMap) { m.emissive.set('#ffffff'); m.emissiveIntensity = k; } });

  // fabrics, printed into an area (shape units, y up)
  const gingham = (g, x, y, w, h, c = C.burgundy, s = 0.42, ground = C.lace) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = ground; g.fillRect(x, y, w, h);
    g.globalAlpha = 0.5; g.fillStyle = c;
    for (let i = 0; i * s < w + s; i += 2) g.fillRect(x + i * s, y, s, h);
    for (let j = 0; j * s < h + s; j += 2) g.fillRect(x, y + j * s, w, s);
    g.restore();
  };
  const toile = (g, x, y, w, h, seed, ground = C.pink, ink = C.roseDark) => {
    const r = P2.rng(seed);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = ground; g.fillRect(x, y, w, h);
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 0.045; g.lineCap = 'round';
    for (let yy = y + 0.6; yy < y + h; yy += 2.2) for (let xx = x + ((yy * 7) % 2.4) - 1; xx < x + w + 1; xx += 2.4) {
      const kind = Math.floor(r() * 3);
      g.save(); g.translate(xx + r() * 0.4, yy + r() * 0.4);
      if (kind === 0) {   // a little tree and grass
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.6); g.stroke();
        g.beginPath(); g.arc(0, 0.85, 0.32, 0, 7); g.arc(-0.22, 0.65, 0.22, 0, 7); g.arc(0.24, 0.67, 0.22, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(-0.5, 0); g.lineTo(0.5, 0); g.stroke();
      } else if (kind === 1) {   // a bird
        g.beginPath(); g.moveTo(-0.35, 0.4); g.quadraticCurveTo(-0.15, 0.6, 0, 0.45); g.quadraticCurveTo(0.15, 0.6, 0.35, 0.4); g.stroke();
      } else {   // a sprig of flowers
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.2, 0.4, 0, 0.8); g.stroke();
        for (const [fx, fy] of [[0, 0.85], [0.22, 0.5], [-0.2, 0.35]]) { g.beginPath(); g.arc(fx, fy, 0.1, 0, 7); g.fill(); }
      }
      g.restore();
    }
    g.restore();
  };
  const floral = (g, x, y, w, h, seed, ground = C.cream) => {
    const r = P2.rng(seed);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = ground; g.fillRect(x, y, w, h);
    for (let i = 0; i < w * h * 1.4; i++) {
      const fx = x + r() * w, fy = y + r() * h;
      g.fillStyle = C.leaf; g.globalAlpha = 0.7;
      g.beginPath(); g.ellipse(fx + 0.17, fy - 0.08, 0.13, 0.06, 0.5, 0, 7); g.fill();
      g.fillStyle = r() < 0.5 ? C.rose : C.burgundy; g.globalAlpha = 0.85;
      g.beginPath(); g.arc(fx, fy, 0.11 + r() * 0.06, 0, 7); g.fill();
    }
    g.restore();
  };
  // lace: a scalloped strip along a horizontal edge (y), growing downwards (dir -1) or upwards (1)
  const lacePath = (x0, x1, y, dir = -1, s = 0.32) => {
    const p = new Path2D();
    p.moveTo(x0, y);
    for (let x = x0; x < x1 - 1e-6; x += s) p.arc(x + s / 2, y, s / 2, 0, Math.PI, dir > 0);
    p.lineTo(x1, y); p.closePath();
    return p;
  };
  const laceV = (x, y0, y1, dir = 1, s = 0.32) => {   // along a vertical edge, scallops to the right (1) or left (-1)
    const p = new Path2D();
    p.moveTo(x, y0);
    for (let y = y0; y < y1 - 1e-6; y += s) p.arc(x, y + s / 2, s / 2, -Math.PI / 2, Math.PI / 2, dir < 0);
    p.lineTo(x, y1); p.closePath();
    return p;
  };
  const laceHoles = (g, x0, x1, y, s = 0.32) => { g.fillStyle = 'rgba(120,100,80,0.35)'; for (let x = x0 + s / 2; x < x1; x += s) { g.beginPath(); g.arc(x, y, 0.045, 0, 7); g.fill(); } };
  // a satin bow
  const bow = (P, x, y, s, color = C.burgundy) => {
    const loops = new Path2D();
    loops.moveTo(x, y); loops.bezierCurveTo(x - 1.2 * s, y + 0.8 * s, x - 1.3 * s, y - 0.7 * s, x, y);
    loops.moveTo(x, y); loops.bezierCurveTo(x + 1.2 * s, y + 0.8 * s, x + 1.3 * s, y - 0.7 * s, x, y);
    const tails = polyPath([[x - 0.1 * s, y], [x - 0.6 * s, y - 1.2 * s], [x - 0.35 * s, y - 1.1 * s], [x, y - 0.2 * s], [x + 0.35 * s, y - 1.1 * s], [x + 0.6 * s, y - 1.2 * s], [x + 0.1 * s, y]]);
    P.layer(tails, shade(color, -0.08), { depth: 0.3 });
    P.layer(loops, color, { depth: 0.4, rim: 0.3 });
    P.layer(ellPath(x, y, 0.2 * s, 0.24 * s), shade(color, 0.1), { depth: 0.2 });
  };
  // a rose: petals in rings
  const rose = (P, x, y, s, color = C.roseDark) => {
    P.layer((g) => { g.beginPath(); g.ellipse(x + s * 0.9, y - s * 0.3, s * 0.7, s * 0.3, -0.4, 0, 7); g.ellipse(x - s * 0.8, y - s * 0.45, s * 0.6, s * 0.26, 0.5, 0, 7); g.fill(); }, C.leaf, { depth: 0.2 });
    P.layer(circlePath(x, y, s), color, { depth: 0.4, rim: 0.3 });
    P.draw((g) => { g.strokeStyle = shade(color, -0.25); g.lineWidth = s * 0.09; for (let k = 0.75; k > 0.15; k -= 0.22) { g.beginPath(); g.arc(x + s * 0.05, y, s * k, 0.4, 5.6); g.stroke(); } });
  };
  // a botanical print: cream card, a stem with leaves and a bloom
  const botanical = (g, x, y, w, h, k) => {
    g.fillStyle = C.paper; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(90,70,50,0.35)'; g.lineWidth = 0.03; g.strokeRect(x + w * 0.08, y + h * 0.06, w * 0.84, h * 0.88);
    const cx = x + w / 2;
    g.strokeStyle = C.leafDark; g.lineWidth = Math.max(0.04, w * 0.03);
    g.beginPath(); g.moveTo(cx, y + h * 0.15); g.quadraticCurveTo(cx + w * 0.1, y + h * 0.5, cx, y + h * 0.75); g.stroke();
    g.fillStyle = C.leaf;
    for (let i = 0; i < 4; i++) { const ly = y + h * (0.25 + i * 0.12), side = i % 2 ? 1 : -1; g.beginPath(); g.ellipse(cx + side * w * 0.14, ly, w * 0.13, w * 0.05, side * 0.5, 0, 7); g.fill(); }
    g.fillStyle = [C.roseDark, C.burgundy, '#c98a3a', '#7d6ea8'][k % 4];
    for (let a = 0; a < 6; a++) { g.beginPath(); g.ellipse(cx + Math.cos(a) * w * 0.08, y + h * 0.78 + Math.sin(a) * w * 0.08, w * 0.08, w * 0.05, a, 0, 7); g.fill(); }
    g.fillStyle = '#e8c86a'; g.beginPath(); g.arc(cx, y + h * 0.78, w * 0.045, 0, 7); g.fill();
  };
  // a handwritten note: paper with ruled lines and a few words
  const note = (g, P, x, y, w, h, k, ground = C.paper) => {
    g.fillStyle = ground; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(110,140,170,0.35)'; g.lineWidth = 0.025;
    for (let ly = y + h * 0.2; ly < y + h * 0.85; ly += Math.max(0.28, h * 0.13)) { g.beginPath(); g.moveTo(x + w * 0.08, ly); g.lineTo(x + w * 0.92, ly); g.stroke(); }
    txt(g, P, NOTES[k % NOTES.length], x + w / 2, y + h * 0.62, Math.min(w * 0.14, h * 0.2), { font: HAND, weight: 400, color: '#3a2c5a', maxW: w * 0.85 });
  };
  // a grey photo: a figure or two on a pale ground
  const photo = (g, x, y, w, h, n = 2, tone = '#4a423c', bg = '#cfc7ba') => {
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    g.fillStyle = tone;
    for (let i = 0; i < n; i++) {
      const cx = x + w * ((i + 0.5) / n), s = w / n;
      g.beginPath(); g.ellipse(cx, y, s * 0.4, h * 0.4, 0, 0, Math.PI); g.fill();
      g.beginPath(); g.ellipse(cx, y + h * 0.55, s * 0.17, h * 0.17, 0, 0, 7); g.fill();
    }
  };
  // a gilt frame (ornate gold) around a rectangle or an oval
  const gilt = (P, x, y, w, h, { oval = false, b = null } = {}) => {
    const t = b ?? Math.min(w, h) * 0.14;
    const outer = oval ? ellPath(x + w / 2, y + h / 2, w / 2, h / 2) : roundPath(x, y, w, h, t * 0.4);
    P.layer((g) => {
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      [[0, C.brassDark], [0.3, C.brassLight], [0.55, C.brass], [0.8, C.brassLight], [1, C.brassDark]].forEach(([s, c]) => gr.addColorStop(s, c));
      g.fillStyle = gr; g.fill(outer);
    }, '#000', { depth: 0.6, rim: 0.4 });
    P.draw((g) => {   // beading round the frame
      g.fillStyle = 'rgba(255,240,200,0.55)';
      const n = Math.round((w + h) * 2.2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const px = oval ? x + w / 2 + Math.cos(a) * (w / 2 - t * 0.3) : x + w / 2 + Math.max(-1, Math.min(1, Math.cos(a) * 1.5)) * (w / 2 - t * 0.3);
        const py = oval ? y + h / 2 + Math.sin(a) * (h / 2 - t * 0.3) : y + h / 2 + Math.max(-1, Math.min(1, Math.sin(a) * 1.5)) * (h / 2 - t * 0.3);
        g.beginPath(); g.arc(px, py, t * 0.12, 0, 7); g.fill();
      }
    });
    return oval ? ellPath(x + w / 2, y + h / 2, w / 2 - t, h / 2 - t) : rectPath(x + t, y + t, w - 2 * t, h - 2 * t);
  };
  // a trailing plant: leaves along a hanging curve from (x, y), length len
  const trail = (P, x, y, len, seed, side = 1) => {
    const r = P2.rng(seed);
    P.layer((g) => {
      g.lineWidth = 0.06; g.strokeStyle = C.leafDark;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + side * 0.8, y - len * 0.3, x - side * 0.4, y - len * 0.7, x + side * 0.3, y - len); g.stroke();
      for (let i = 0; i < len * 3; i++) {
        const t = i / (len * 3), lx = x + side * Math.sin(t * 3) * 0.6 + (r() - 0.5) * 0.5, ly = y - t * len;
        g.beginPath(); g.ellipse(lx, ly, 0.32, 0.18, (r() - 0.5) * 2, 0, 7); g.fill();
      }
    }, C.leaf, { depth: 0.3, lip: 0.3 });
  };

  // ---- the printed ground: warm floorboards, the rug, an open scrapbook -----------------------------------------------
  H.printGround(({ g, ppu, X, Z, rnd: r }) => {
    const B = 2.2;
    for (let j = -21; j < 21; j++) {
      let x = -90 + ((j * 37) % 9);
      while (x < 90) {
        const len = 8 + r() * 10, tone = r();
        g.fillStyle = tone < 0.33 ? C.woodLight : tone < 0.66 ? shade(C.woodLight, -0.06) : shade(C.wood, 0.08);
        g.fillRect(X(x), Z(j * B), len * ppu, B * ppu + 1);
        g.strokeStyle = 'rgba(60,35,18,0.25)'; g.lineWidth = 0.04 * ppu; g.strokeRect(X(x), Z(j * B), len * ppu, B * ppu);
        for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(70,40,20,0.12)'; g.lineWidth = 0.03 * ppu; const zz = Z(j * B + r() * B); g.beginPath(); g.moveTo(X(x), zz); g.lineTo(X(x + len), zz + (r() - 0.5) * 0.2 * ppu); g.stroke(); }
        x += len;
      }
    }
    // warm light from the window and under the booth
    for (const [x, z, rad, a] of [[-14, -4, 18, 0.18], [3, -1, 14, 0.12], [25, -5, 8, 0.12]]) {
      const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad * ppu);
      gr.addColorStop(0, `rgba(255,220,160,${a})`); gr.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = gr; g.fillRect(X(x - rad), Z(z - rad), 2 * rad * ppu, 2 * rad * ppu);
    }
    // the oriental rug in front of the booth
    const rx0 = -7, rx1 = 13, rz0 = -0.6, rz1 = 9.2;
    g.save(); g.shadowColor = 'rgba(40,20,10,0.3)'; g.shadowBlur = 0.3 * ppu;
    g.fillStyle = C.rug; g.fillRect(X(rx0), Z(rz0), (rx1 - rx0) * ppu, (rz1 - rz0) * ppu); g.restore();
    const band = (inset, w, color) => { g.strokeStyle = color; g.lineWidth = w * ppu; g.strokeRect(X(rx0 + inset), Z(rz0 + inset), (rx1 - rx0 - 2 * inset) * ppu, (rz1 - rz0 - 2 * inset) * ppu); };
    band(0.5, 0.6, C.navy); band(1.0, 0.18, '#d9b98a'); band(1.5, 0.5, C.rugDark);
    for (let i = 0; i < 26; i++) {   // little flowers in the border
      const t = i / 26, px = rx0 + 0.5 + t * (rx1 - rx0 - 1);
      for (const pz of [rz0 + 0.5, rz1 - 0.5]) { g.fillStyle = '#d9b98a'; g.beginPath(); g.arc(X(px), Z(pz), 0.14 * ppu, 0, 7); g.fill(); }
    }
    const mx = X((rx0 + rx1) / 2), mz = Z((rz0 + rz1) / 2);
    g.fillStyle = C.navy; g.beginPath(); g.ellipse(mx, mz, 3.6 * ppu, 2.2 * ppu, 0, 0, 7); g.fill();
    g.fillStyle = '#d9b98a'; g.beginPath(); g.ellipse(mx, mz, 2.6 * ppu, 1.5 * ppu, 0, 0, 7); g.fill();
    g.fillStyle = C.rugDark; g.beginPath(); g.ellipse(mx, mz, 1.6 * ppu, 0.9 * ppu, 0, 0, 7); g.fill();
    for (let a = 0; a < 8; a++) { g.fillStyle = '#c45a4a'; g.beginPath(); g.ellipse(mx + Math.cos(a * 0.785) * 1.1 * ppu, mz + Math.sin(a * 0.785) * 0.6 * ppu, 0.35 * ppu, 0.18 * ppu, a * 0.785, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,240,220,0.06)'; for (let k = 0; k < 900; k++) g.fillRect(X(rx0 + r() * (rx1 - rx0)), Z(rz0 + r() * (rz1 - rz0)), 0.1 * ppu, 0.1 * ppu);
    g.strokeStyle = '#efe2c8'; g.lineWidth = 0.05 * ppu;   // fringe
    for (let z = rz0 + 0.2; z < rz1; z += 0.22) for (const [x, d] of [[rx0, -0.5], [rx1, 0.5]]) { g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + d), Z(z)); g.stroke(); }
    // an open scrapbook on the floor in front of the rug (fills the bottom of the phone frame)
    g.save(); g.translate(X(4), Z(15)); g.rotate(-0.12);
    g.shadowColor = 'rgba(40,20,10,0.3)'; g.shadowBlur = 0.25 * ppu; g.shadowOffsetY = 0.08 * ppu;
    g.fillStyle = C.burgundyDark; g.fillRect(-3.3 * ppu, -2.2 * ppu, 6.6 * ppu, 4.4 * ppu); g.shadowColor = 'transparent';
    g.fillStyle = C.paper; g.fillRect(-3.1 * ppu, -2.0 * ppu, 3.0 * ppu, 4.0 * ppu); g.fillRect(0.1 * ppu, -2.0 * ppu, 3.0 * ppu, 4.0 * ppu);
    g.fillStyle = '#d0c6b6'; g.fillRect(-2.7 * ppu, -1.6 * ppu, 1.6 * ppu, 1.9 * ppu); g.fillRect(0.6 * ppu, -0.4 * ppu, 2.0 * ppu, 1.5 * ppu);
    g.fillStyle = C.rose; g.fillRect(-1.0 * ppu, 0.6 * ppu, 0.7 * ppu, 1.2 * ppu);
    g.fillStyle = 'rgba(217,165,168,0.7)'; g.fillRect(-2.9 * ppu, -1.75 * ppu, 0.8 * ppu, 0.3 * ppu); g.fillRect(1.9 * ppu, -0.55 * ppu, 0.8 * ppu, 0.3 * ppu);
    g.fillStyle = C.leaf; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse((0.9 + i * 0.35) * ppu, (1.5 - i * 0.12) * ppu, 0.2 * ppu, 0.08 * ppu, 0.6, 0, 7); g.fill(); }
    g.restore();
  });

  // ---- the back wall: sage plaster panels -------------------------------------------------------------------------------
  const WALL_H = 48;
  const sageWall = (w, seed) => (P) => {
    const r = P2.rng(seed);
    P.gradient(shade(C.sage, 0.04), shade(C.sage, -0.08), 0.3); P.felt(0.3);
    P.draw((g) => {   // a soft limewash mottle and a faint damask
      for (let i = 0; i < w * 10; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,240,0.07)' : 'rgba(50,60,40,0.05)'; g.beginPath(); g.ellipse(-w / 2 + r() * w, r() * WALL_H, 0.8 + r() * 2.4, 0.5 + r() * 1.6, r() * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,240,0.1)'; g.lineWidth = 0.05;
      for (let y = 3; y < WALL_H; y += 4) for (let x = -w / 2 + ((y / 4) % 2) * 2; x < w / 2; x += 4) { g.beginPath(); g.ellipse(x, y, 0.6, 1.0, 0, 0, 7); g.moveTo(x, y - 1.3); g.lineTo(x, y + 1.3); g.stroke(); }
    });
    P.layer(rectPath(-w / 2, 0, w, 1.3), '#f3eee2', { depth: 0.5 });   // skirting
    P.layer(rectPath(-w / 2, 31.5, w, 1.4), '#f6f2e8', { depth: 0.8, rim: 0.3 });   // the cornice
    P.layer(rectPath(-w / 2, 31.2, w, 0.3), '#e6dfcf', { depth: 0.3 });
  };

  // left: the arched alcove with a stained-glass window, shelves and hanging plants; a wall shelf of frames
  const AL = { x: 1.2, y: 1.3, w: 11.4, h: 25 };
  const left = popup(P2.shape.rect(26, WALL_H), (P) => {
    sageWall(26, 3)(P);
    // the alcove: a paler arch with a white surround
    P.layer(archPath(AL.x - 0.6, AL.y, AL.w + 1.2, AL.h + 0.6), '#f4f0e6', { depth: 0.7, rim: 0.3 });
    P.layer(archPath(AL.x, AL.y, AL.w, AL.h), shade(C.sageLight, 0.04), { depth: 0.3 });
    P.innerShade('#3a4430', { alpha: 0.12, blurPx: 10 });
    // the window: white frame, panes of daylight, a stained-glass fan at the top
    const WX = AL.x + 1.0, WW = 6.4, WY = 6.5, WH = 15;
    P.layer(archPath(WX - 0.3, WY - 0.3, WW + 0.6, WH + 0.6), '#fbfaf5', { depth: 0.5 });
    const panes = new Path2D();
    for (let c = 0; c < 3; c++) for (let rr = 0; rr < 3; rr++) panes.rect(WX + 0.2 + c * (WW - 0.4) / 3 + 0.08, WY + 0.2 + rr * 2.9 + 0.08, (WW - 0.4) / 3 - 0.16, 2.9 - 0.16);
    P.layer((g) => { const gr = g.createLinearGradient(0, WY, 0, WY + 9); gr.addColorStop(0, '#dfe9d6'); gr.addColorStop(1, '#f6f7ec'); g.fillStyle = gr; g.fill(panes); }, '#000', { depth: 0.2 });
    neon(P, panes, '#fff1c8');
    P.draw((g) => { g.fillStyle = 'rgba(93,112,72,0.55)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(WX + 0.4 + rnd() * (WW - 0.8), WY + 0.4 + rnd() * 3.5, 0.5, 0.25, rnd() * 3, 0, 7); g.fill(); } });   // a garden outside
    const fanCx = WX + WW / 2, fanCy = WY + 9.2, fanR = WW / 2 - 0.25;
    const colours = ['#e0a33a', '#6f9a5a', '#c2475a', '#4a6fa5', '#e9c46a', '#8a5aa5', '#c2475a', '#6f9a5a'];
    colours.forEach((col, i) => {
      const a0 = Math.PI - (i * Math.PI) / colours.length, a1 = Math.PI - ((i + 1) * Math.PI) / colours.length;
      const seg = new Path2D(); seg.moveTo(fanCx, fanCy); seg.arc(fanCx, fanCy, fanR, -a0, -a1); seg.closePath();
      const flip = new Path2D(); flip.moveTo(fanCx, fanCy); flip.lineTo(fanCx + Math.cos(a0) * fanR, fanCy + Math.sin(a0) * fanR); flip.arc(fanCx, fanCy, fanR, a0, a1, true); flip.closePath();
      P.layer(flip, col, { depth: 0.15, lip: 0 }); neon(P, flip, col);
    });
    P.layer((g) => { g.lineWidth = 0.12; g.strokeStyle = '#2a241e'; for (let i = 0; i <= colours.length; i++) { const a = (i * Math.PI) / colours.length; g.beginPath(); g.moveTo(fanCx, fanCy); g.lineTo(fanCx + Math.cos(a) * fanR, fanCy + Math.sin(a) * fanR); g.stroke(); } g.beginPath(); g.arc(fanCx, fanCy, fanR, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(fanCx, fanCy, 0.9, 0, Math.PI); g.stroke(); }, '#2a241e', { depth: 0.15, lip: 0 });
    P.layer((g) => { g.fillRect(WX + 0.2, WY + 2.95, WW - 0.4, 0.14); g.fillRect(WX + 0.2, WY + 5.85, WW - 0.4, 0.14); g.fillRect(WX + 0.2, WY + 8.75, WW - 0.4, 0.14); g.fillRect(WX + WW / 2 - 0.07, WY + 0.2, 0.14, 8.7); }, '#fbfaf5', { depth: 0.2, lip: 0.2 });
    // shelves to the right of the window: books and pots
    const SX = WX + WW + 0.6, SW = AL.x + AL.w - 0.4 - SX;
    for (let s = 0; s < 4; s++) {
      const sy = 6 + s * 3.6;
      P.layer(rectPath(SX, sy, SW, 0.25), '#fbfaf5', { depth: 0.6 });
      P.layer((g) => {
        let x = SX + 0.1;
        while (x < SX + SW - 0.4) { const bw = 0.25 + rnd() * 0.25, bh = 1.5 + rnd() * 1.2; g.fillStyle = [C.burgundy, C.sageDark, '#c9a46a', C.navy, '#d9c4a0', C.roseDark][Math.floor(rnd() * 6)]; g.fillRect(x, sy + 0.25, bw, bh); x += bw + 0.03; if (rnd() < 0.15) x += 0.6; }
      }, '#000', { depth: 0.35, lip: 0.2 });
    }
    P.layer(roundPath(SX + 0.3, 20.75, 1.0, 0.9, 0.15), '#b56a42', { depth: 0.4 });
    trail(P, SX + 0.8, 21.6, 3.2, 9, 1);
    // hanging plants inside the arch
    for (const [px, len, sd] of [[AL.x + 2.0, 6.5, 2], [AL.x + AL.w - 2.2, 5.2, 4]]) {
      P.layer((g) => { g.lineWidth = 0.04; g.strokeStyle = '#7a6a54'; g.beginPath(); g.moveTo(px, AL.y + AL.h - 1.6); g.lineTo(px - 0.5, AL.y + AL.h - 3.6); g.moveTo(px, AL.y + AL.h - 1.6); g.lineTo(px + 0.5, AL.y + AL.h - 3.6); g.stroke(); }, '#7a6a54', { depth: 0.1, lip: 0 });
      P.layer(roundPath(px - 0.6, AL.y + AL.h - 4.4, 1.2, 0.9, 0.3), '#c9b08a', { depth: 0.4 });
      trail(P, px - 0.2, AL.y + AL.h - 4.0, len, sd, -1); trail(P, px + 0.3, AL.y + AL.h - 4.0, len * 0.7, sd + 1, 1);
    }
    // a wall shelf of framed botanicals, left of the alcove
    P.layer(rectPath(-11.6, 15, 10, 0.4), C.woodDark, { depth: 0.8 });
    for (let i = 0; i < 3; i++) {
      const fx = -11.1 + i * 3.2, fw = 2.6, fh = 3.2 + (i % 2) * 0.6;
      const inner = gilt(P, fx, 15.4, fw, fh, { b: 0.3 });
      P.draw((g) => { g.save(); g.clip(inner); botanical(g, fx + 0.3, 15.7, fw - 0.6, fh - 0.6, i); g.restore(); });
    }
    for (let i = 0; i < 2; i++) {   // and two more hung below it
      const fx = -10 + i * 4.6, fw = 3.0, fh = 3.8;
      const inner = gilt(P, fx, 8.5, fw, fh, { oval: i === 1, b: 0.32 });
      P.draw((g) => { g.save(); g.clip(inner); i ? photo(g, fx, 8.5, fw, fh, 1) : botanical(g, fx + 0.3, 8.8, fw - 0.6, fh - 0.6, 3); g.restore(); });
    }
  }, { x: -24, z: -14, yaw: 0, res: 0.8 });
  lit(left, 0.8);

  // the middle, behind the booth: frames peeking above it
  const middle = popup(P2.shape.rect(22, WALL_H), (P) => {
    sageWall(22, 5)(P);
    const inner = gilt(P, -9.5, 21.5, 3.2, 4.2, { oval: true, b: 0.32 });
    P.draw((g) => { g.save(); g.clip(inner); photo(g, -9.5, 21.5, 3.2, 4.2, 1); g.restore(); });
    const inner2 = gilt(P, 6.0, 22.5, 3.0, 3.6, { b: 0.3 });
    P.draw((g) => { g.save(); g.clip(inner2); botanical(g, 6.3, 22.8, 2.4, 3.0, 1); g.restore(); });
  }, { x: 0, z: -15.2, yaw: 0, res: 0.6 });
  for (const [x, z, w, s] of [[-55, -14.6, 36, 7], [57, -14.8, 34, 9]]) popup(P2.shape.rect(w, WALL_H), sageWall(w, s), { x, z, yaw: 0, effects: 0, res: 0.4 });

  // right: the mood wall (notes, botanicals, polaroids, tags, a gilt frame), the burgundy fan, a bead garland,
  // dried flowers
  const right = popup(P2.shape.rect(30, WALL_H), (P) => {
    sageWall(30, 11)(P);
    const r = P2.rng(23);
    const items = [];
    const place = (x, y, w, h, kind) => items.push({ x, y, w, h, kind, k: items.length, rot: (r() - 0.5) * 0.12 });
    [[-13.5, 17.5, 2.6, 3.4, 'botanical'], [-10.5, 18.4, 2.8, 2.4, 'note'], [-7.2, 17.2, 2.4, 3.0, 'polaroid'], [-13.2, 12.8, 2.4, 3.2, 'note'],
     [-10.2, 13.2, 2.6, 3.4, 'botanical'], [-7.0, 12.8, 2.2, 2.8, 'tag'], [-4.4, 15.2, 2.4, 3.0, 'polaroid'], [-1.6, 17.8, 2.8, 2.2, 'note'],
     [-1.2, 13.6, 2.6, 3.4, 'botanical'], [1.8, 15.6, 2.2, 2.8, 'polaroid'], [-13.4, 8.6, 2.4, 3.0, 'polaroid'], [-10.6, 9.2, 2.6, 2.2, 'note'],
     [6.0, 9.2, 2.6, 3.2, 'botanical'], [9.2, 9.6, 2.2, 2.6, 'tag'], [11.6, 9.0, 2.4, 3.0, 'note'], [5.6, 13.6, 2.2, 2.8, 'tag']].forEach((it) => place(...it));
    P.layer((g) => items.forEach((it) => { g.save(); g.translate(it.x + it.w / 2, it.y + it.h / 2); g.rotate(it.rot); g.fillStyle = it.kind === 'tag' ? C.kraft : it.kind === 'polaroid' ? '#fbfaf5' : C.paper; g.fillRect(-it.w / 2, -it.h / 2, it.w, it.h); g.restore(); }), '#000', { depth: 0.3, lip: 0.4 });
    P.draw((g) => items.forEach((it) => {
      g.save(); g.translate(it.x + it.w / 2, it.y + it.h / 2); g.rotate(it.rot); g.translate(-it.w / 2, -it.h / 2);
      if (it.kind === 'botanical') botanical(g, 0, 0, it.w, it.h, it.k);
      else if (it.kind === 'note') note(g, P, 0, 0, it.w, it.h, it.k);
      else if (it.kind === 'polaroid') photo(g, it.w * 0.08, it.h * 0.24, it.w * 0.84, it.h * 0.68, 1 + (it.k % 2));
      else { g.strokeStyle = 'rgba(60,40,20,0.6)'; g.lineWidth = 0.04; g.beginPath(); g.arc(it.w / 2, it.h * 0.85, 0.14, 0, 7); g.stroke(); txt(g, P, NOTES[(it.k + 3) % NOTES.length], it.w / 2, it.h * 0.45, it.w * 0.13, { font: HAND, weight: 400, color: C.ink, maxW: it.w * 0.85 }); }
      g.fillStyle = 'rgba(217,165,168,0.75)'; g.fillRect(it.w / 2 - 0.4, it.h - 0.18, 0.8, 0.32);   // washi tape
      g.restore();
    }));
    // a gilt frame with a pressed flower
    const inner = gilt(P, -4.6, 8.6, 3.6, 4.6, { b: 0.36 });
    P.draw((g) => { g.save(); g.clip(inner); botanical(g, -4.24, 8.96, 2.88, 3.88, 0); g.restore(); });
    // the burgundy folding fan
    const fx = 3.6, fy = 20.4, fr = 3.4;
    const fan = new Path2D(); fan.moveTo(fx, fy); fan.arc(fx, fy, fr, Math.PI * 0.12, Math.PI * 0.88); fan.closePath();
    P.layer(fan, C.burgundy, { depth: 0.5, rim: 0.3 });
    P.draw((g) => { g.strokeStyle = 'rgba(255,220,220,0.25)'; g.lineWidth = 0.05; for (let i = 0; i <= 14; i++) { const a = Math.PI * (0.12 + i * 0.76 / 14); g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); g.stroke(); } g.strokeStyle = C.brassLight; g.lineWidth = 0.08; g.beginPath(); g.arc(fx, fy, fr * 0.96, Math.PI * 0.12, Math.PI * 0.88); g.stroke(); });
    P.layer(circlePath(fx, fy, 0.3), C.brass, { depth: 0.3 });
    P.layer((g) => { g.lineWidth = 0.08; g.strokeStyle = C.burgundy; g.beginPath(); g.moveTo(fx, fy - 0.2); g.lineTo(fx, fy - 2.6); g.stroke(); }, C.burgundy, { depth: 0.1, lip: 0 });
    P.layer(ellPath(fx, fy - 2.9, 0.18, 0.45), C.burgundy, { depth: 0.2 });
    // a bead garland swagged across the top
    P.layer((g) => { g.lineWidth = 0.04; g.strokeStyle = '#8a6a4a'; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, x = -14 + t * 28, y = 23.5 - Math.sin(t * Math.PI * 2) ** 2 * 1.6; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }, '#8a6a4a', { depth: 0.1, lip: 0 });
    P.layer((g) => { for (let i = 0; i <= 64; i++) { const t = i / 64, x = -14 + t * 28, y = 23.5 - Math.sin(t * Math.PI * 2) ** 2 * 1.6; g.beginPath(); g.arc(x, y, 0.16, 0, 7); g.fill(); } }, '#c89a62', { depth: 0.3, lip: 0.3 });
    // a hanging bunch of dried flowers
    P.layer((g) => { g.lineWidth = 0.07; g.strokeStyle = '#8a7a52'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(12.6, 22.4); g.lineTo(12.6 + (i - 3) * 0.35, 18.2 + (i % 2) * 0.4); g.stroke(); } }, '#8a7a52', { depth: 0.15, lip: 0 });
    P.layer((g) => { for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(12.6 + (rnd() - 0.5) * 2.6, 17.8 + rnd() * 1.4, 0.24, 0, 7); g.fill(); } }, '#c9a0a8', { depth: 0.3 });
    P.layer((g) => { g.fillRect(12.2, 22.1, 0.8, 0.5); }, C.burgundy, { depth: 0.2 });
  }, { x: 25, z: -14.2, yaw: 0, res: 0.8 });

  // ---- the booth: a patchwork prism fold with lace, brass corners and a cut opening ----------------------------------
  const BW = 11.4, BD = 7.6, BH = 17, bev = 1.0;
  const BX = 2.5, BZ = -4.2;
  const foot = [[-BW / 2 + bev, 0], [BW / 2 - bev, 0], [BW / 2, -bev], [BW / 2, -BD + bev], [BW / 2 - bev, -BD], [-BW / 2 + bev, -BD], [-BW / 2, -BD + bev], [-BW / 2, -bev]];
  const FRONT = BW - 2 * bev;
  const OPEN = { x0: 4.6, x1: 8.8, y0: 0.6, y1: 14.6 };
  // patchwork: rows of panels in four fabrics, seams and lace between some rows
  const patchwork = (len, seed) => (P) => {
    const r = P2.rng(seed);
    const rows = [[0, 4.2], [4.2, 8.8], [8.8, 12.6], [12.6, BH]];
    P.draw((g) => {
      rows.forEach(([y0, y1], ri) => {
        let x = 0, k = Math.floor(r() * 4) + ri;
        while (x < len) {
          const w = Math.min(len - x, 2.2 + r() * 2.2);
          const f = k++ % 4;
          if (f === 0) gingham(g, x, y0, w, y1 - y0, C.burgundy, 0.36);
          else if (f === 1) toile(g, x, y0, w, y1 - y0, seed * 7 + ri * 3 + x);
          else if (f === 2) floral(g, x, y0, w, y1 - y0, seed * 11 + ri + x);
          else { g.fillStyle = C.sageLight; g.fillRect(x, y0, w, y1 - y0); }
          g.strokeStyle = 'rgba(80,50,40,0.35)'; g.lineWidth = 0.04; g.setLineDash([0.12, 0.1]); g.strokeRect(x + 0.08, y0 + 0.08, w - 0.16, y1 - y0 - 0.16); g.setLineDash([]);
          x += w;
        }
      });
    });
    P.layer((g) => { for (const y of [4.2, 12.6]) g.fill(lacePath(0, len, y, -1, 0.3)); }, C.lace, { depth: 0.25, lip: 0.3 });
    P.draw((g) => { for (const y of [4.2, 12.6]) laceHoles(g, 0, len, y - 0.1, 0.3); });
    P.layer(rectPath(0, 0, len, 0.45), C.brass, { depth: 0.5, rim: 0.3 });   // brass base
    P.layer(rectPath(0, 15.5, len, 0.35), C.brass, { depth: 0.5, rim: 0.3 });   // brass under the roof
    P.innerShade('#3a1a14', { alpha: 0.18, blurPx: 12 });
  };
  const boothFront = (P) => {
    patchwork(FRONT, 4)(P);
    // the ENTER placard in an ornate gilt frame
    const inner = gilt(P, 0.45, 8.6, 3.6, 4.4, { b: 0.42 });
    P.layer(inner, '#fbf6ea', { depth: 0.2, lip: 0 });
    P.draw((g) => { g.strokeStyle = C.brass; g.lineWidth = 0.04; g.strokeRect(1.05, 9.2, 2.4, 3.2); });
    P.text('ENTER', 2.25, 10.8, { size: 0.62, font: SERIF, weight: 700, color: C.ink });
    P.text('~ please ~', 2.25, 10.05, { size: 0.3, font: SERIF, italic: true, weight: 600, color: C.burgundy });
    // the brass letterbox print slot with a ticket coming out
    P.layer(roundPath(0.7, 4.8, 2.6, 1.9, 0.25), C.brass, { depth: 0.8, rim: 0.4 });
    P.layer(roundPath(0.95, 5.65, 2.1, 0.32, 0.12), '#2a1a12', { depth: 0.3 });
    P.layer(rectPath(1.4, 4.3, 1.2, 1.4), '#fbf6ea', { depth: 0.4 });
    P.draw((g) => { for (let i = 0; i < 9; i++) { g.fillStyle = '#2e221c'; g.fillRect(1.55 + i * 0.1, 4.45, 0.05 + (i % 3) * 0.02, 0.5); } });
    // a polaroid, a note and little bows pinned to it
    P.layer(rectPath(0.6, 1.0, 1.8, 2.1), '#fbfaf5', { depth: 0.4 });
    P.draw((g) => photo(g, 0.72, 1.5, 1.56, 1.45, 2));
    P.layer(rectPath(2.6, 1.5, 1.6, 1.8), C.paper, { depth: 0.4 });
    P.draw((g) => note(g, P, 2.6, 1.5, 1.6, 1.8, 6));
    bow(P, 3.7, 7.4, 0.45); bow(P, 1.1, 13.8, 0.35);
  };
  const boothSide = (len) => (P) => {
    patchwork(len, Math.round(len * 7))(P);
    P.layer(rectPath(len / 2 - 1.2, 7.6, 2.0, 2.4), '#fbfaf5', { depth: 0.4 });
    P.draw((g) => photo(g, len / 2 - 1.08, 8.2, 1.76, 1.6, 1));
    const inner = gilt(P, len / 2 - 1.0, 10.6, 2.2, 2.8, { oval: true, b: 0.26 });
    P.draw((g) => { g.save(); g.clip(inner); photo(g, len / 2 - 1.0, 10.6, 2.2, 2.8, 1); g.restore(); });
    bow(P, len / 2 + 1.4, 6.6, 0.42);
    P.layer(rectPath(len / 2 - 1.8, 2.0, 2.0, 2.4), C.paper, { depth: 0.4 });
    P.draw((g) => note(g, P, len / 2 - 1.8, 2.0, 2.0, 2.4, 2));
  };
  const back = (P) => patchwork(FRONT, 9)(P);
  const corner = (P) => {
    P.draw((g) => { const gr = g.createLinearGradient(0, 0, Math.SQRT2 * bev, 0); [[0, C.brassDark], [0.5, C.brassLight], [1, C.brassDark]].forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(-1, -1, Math.SQRT2 * bev + 2, BH + 2); });
    P.innerShade('#4a3110', { alpha: 0.25, blurPx: 8 });
  };
  const side = boothSide(BD - 2 * bev);
  const boothNode = prismFold(foot, {
    paper: H.paper, h: BH, roof: 'flat',
    paints: { wall: [boothFront, corner, side, corner, back, corner, side, corner], roof: (P) => { P.gradient('#efe2c8', '#d9c4a0', 0.2); P.felt(0.4); } },
    holes: { 0: [[[OPEN.x0, OPEN.y0], [OPEN.x1, OPEN.y0], [OPEN.x1, OPEN.y1], [OPEN.x0, OPEN.y1]]] },
    print: H.cardOpts(BX, BZ),
  });
  const booth = popup(null, null, { node: boothNode, x: BX, z: BZ, height: BH });
  const openX = BX - FRONT / 2 + (OPEN.x0 + OPEN.x1) / 2;

  // the interior: a toile wall, a lens and a small warm light
  const interior = popup(P2.shape.rect(5.6, 14.4), (P) => {
    P.draw((g) => toile(g, -2.8, 0, 5.6, 14.4, 51, '#e8d6cf', '#9a6a6e'));
    P.innerShade('#2a1410', { alpha: 0.5, blurPx: 20 });
    P.layer(roundPath(-1.4, 6.4, 2.8, 2.1, 0.25), '#2a1c16', { depth: 0.6 });
    P.layer(circlePath(0, 9.6, 0.55), '#3a302a', { depth: 0.4, rim: 0.4 });
    const lamp = roundPath(-1.6, 11.4, 3.2, 0.5, 0.25); P.layer(lamp, '#ffe8b8', { depth: 0.3 }); neon(P, lamp, '#ffcf7a');
    P.layer(rectPath(-2.6, 3.0, 5.2, 0.9), C.woodDark, { depth: 0.6 });
  }, { x: openX - 0.4, z: BZ - BD + 1.2, yaw: 0, order: booth.order + 0.5 });
  lit(interior, 0.6);

  // the burgundy velvet curtain with a lace edge and a bow tie-back; it folds away on Enter
  const curtainPts = (w, h) => [[-w / 2, 0.25], [w / 2, 0.15], [w / 2, h], [-w / 2, h]];
  const velvet = (k, withLace) => (P) => {
    P.gradient(shade(C.velvet, 0.05 + k), shade(C.velvet, -0.22 + k), 0);
    P.layer((g) => { for (let i = -3; i <= 3; i++) g.fillRect(i * 0.62 - 0.12, 0, 0.24, 14); }, shade(C.velvet, 0.18 + k), { depth: 0.3, lip: 0.5, shadow: 0.6 });
    P.layer((g) => { for (let i = -3; i <= 3; i++) g.fillRect(i * 0.62 + 0.16, 0, 0.14, 14); }, 'rgba(30,0,6,0.45)', { depth: 0.2, lip: 0, shadow: 0.3 });
    P.felt(0.5);
    if (withLace) {
      P.layer((g) => { g.fill(laceV(-1.2, 0.3, 13.9, -1, 0.3)); g.fillRect(-1.2, 0.3, 0.28, 13.6); }, C.lace, { depth: 0.25, lip: 0.3 });
      P.layer((g) => g.fill(lacePath(-1.2, 1.2, 0.55, 1, 0.3)), C.lace, { depth: 0.25, lip: 0.3 });
      bow(P, -0.3, 6.4, 0.7, shade(C.burgundy, 0.12));
    }
  };
  const curtainBack = popup(curtainPts(2.6, 13.8), velvet(-0.08, false), { x: openX + 1.1, z: BZ - 0.9, yaw: 0, order: booth.order + 0.7 });
  const curtain = popup(curtainPts(2.4, 13.9), velvet(0, true), { x: openX + 0.75, z: BZ - 0.55, yaw: 0, order: booth.order + 0.6 });

  // the marquee on the roof: a cream plate in a wooden frame, "PHOTOBOOTH", bulbs, crowned with roses
  const sign = popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -5.4, 0.8, 10.8, 3.8, 0.5); P2.draw2.rect(g, -0.5, 0, 1, 1); g.beginPath(); g.arc(-4.6, 4.5, 1.0, 0, 7); g.fill(); g.beginPath(); g.arc(4.8, 4.4, 0.9, 0, 7); g.fill(); }, { w: 12.0, h: 5.6 }), (P) => {
    P.fill(C.woodDark);
    P.layer(roundPath(-5.4, 0.8, 10.8, 3.8, 0.5), C.wood, { depth: 0.6, rim: 0.3 });
    P.layer(roundPath(-5.0, 1.15, 10.0, 3.1, 0.35), '#f3e6c8', { depth: 0.5 });
    P.text('PHOTOBOOTH', 0, 2.72, { size: 1.3, font: SERIF, weight: 700, color: C.burgundyDark });
    const bulbs = new Path2D();
    for (let i = 0; i < 18; i++) { const x = -4.7 + i * (9.4 / 17); for (const y of [1.45, 3.95]) { bulbs.moveTo(x + 0.17, y); bulbs.arc(x, y, 0.17, 0, 7); } }
    for (const x of [-4.7, 4.7]) for (const y of [2.28, 3.1]) { bulbs.moveTo(x + 0.17, y); bulbs.arc(x, y, 0.17, 0, 7); }
    P.layer(bulbs, '#fff0c8', { depth: 0.3, lip: 0.5 }); neon(P, bulbs, '#ffd27a');
    rose(P, -4.6, 4.5, 0.75, C.burgundy); rose(P, -3.7, 4.0, 0.5, C.rose); rose(P, 4.8, 4.4, 0.65, C.roseDark); rose(P, 4.0, 3.95, 0.42, C.cream);
  }, { parent: boothNode.userData.top, x: -0.6, z: -2.6, order: booth.order + 0.8 });
  lit(sign);

  // ---- props -----------------------------------------------------------------------------------------------------------
  // the window seat in the alcove: a white box with cushions
  const seatNode = prismFold([[-5.2, 0], [5.2, 0], [5.2, -2.6], [-5.2, -2.6]], { paper: H.paper, h: 2.6, roof: 'flat',
    paints: {
      wall: (P) => { P.gradient('#f6f2e8', '#e4ddcc', 0); P.layer(roundPath(0.5, 0.4, 4.4, 1.6, 0.15), '#ece6d6', { depth: 0.4 }); P.layer(roundPath(5.5, 0.4, 4.4, 1.6, 0.15), '#ece6d6', { depth: 0.4 }); },
      roof: (P) => { P.draw((g) => floral(g, -5.2, -2.6, 10.4, 2.6, 33, '#f0e2d0')); },
    },
    print: H.cardOpts(-17.2, -11.2) });
  const seat = popup(null, null, { node: seatNode, x: -17.2, z: -11.2, height: 2.6 });
  [[-3.4, (P) => P.draw((g) => floral(g, -1.4, 0, 2.8, 2.6, 61, C.cream)), 2.8], [-0.6, (P) => P.fill(C.burgundy), 2.4], [2.2, (P) => P.draw((g) => gingham(g, -1.4, 0, 2.8, 2.6, C.burgundy, 0.3)), 2.8]].forEach(([x, paint, w], i) => {
    popup(P2.shape.roundedRect(w, 2.6, 0.8), (P) => { paint(P); P.felt(0.5); P.innerShade('#3a1a14', { alpha: 0.2, blurPx: 10 }); }, { parent: seatNode.userData.top, x, z: -0.35, order: seat.order + 0.3 + i * 0.01 });
  });
  popup(P2.shape.rect(3.2, 3.0), (P) => { P.draw((g) => gingham(g, -1.6, 0, 3.2, 3.0, C.sageDark, 0.4, '#efe6d0')); P.layer(lacePath(-1.6, 1.6, 0.2, 1, 0.25), '#efe6d0', { depth: 0.2 }); }, { parent: seatNode.userData.top, x: 4.2, z: -1.0, yaw: -0.2, order: seat.order + 0.4 });   // a plaid throw

  // the carved cabinet, left, with bud vases of wildflowers, candles and books on top
  const cabNode = prismFold([[-3.3, 0], [3.3, 0], [3.3, -3.0], [-3.3, -3.0]], { paper: H.paper, h: 5.2, roof: 'flat',
    paints: {
      wall: (P) => {
        P.gradient(C.wood, C.woodDark, 0.2);
        P.draw((g) => { g.strokeStyle = 'rgba(40,20,8,0.25)'; g.lineWidth = 0.04; for (let i = 0; i < 40; i++) { const x = rnd() * 7; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 0.1, 5.2); g.stroke(); } });
        P.layer(rectPath(0.3, 4.0, 6.0, 0.9), shade(C.wood, 0.06), { depth: 0.5 });
        for (const x of [0.3, 3.4]) { P.layer(roundPath(x, 0.5, 2.9, 3.2, 0.2), shade(C.wood, 0.08), { depth: 0.6 }); P.layer(roundPath(x + 0.35, 0.85, 2.2, 2.5, 0.4), shade(C.wood, -0.06), { depth: 0.3 }); }
        P.layer((g) => { g.beginPath(); g.arc(3.05, 2.1, 0.14, 0, 7); g.arc(3.65, 2.1, 0.14, 0, 7); g.arc(3.3, 4.45, 0.12, 0, 7); g.fill(); }, C.brass, { depth: 0.3 });
      },
      roof: (P) => P.gradient(shade(C.wood, 0.1), C.wood, 0.3),
    },
    print: H.cardOpts(-21, -6.5) });
  const cab = popup(null, null, { node: cabNode, x: -21, z: -6.5, height: 5.2 });
  // bud vases: glass bottles with stems and blooms
  [[-2.3, 3.4, C.rose], [-1.3, 4.4, '#efe0b0'], [-0.2, 3.8, C.burgundy], [0.9, 3.0, '#b9a6d6']].forEach(([x, h, bloom], i) => {
    const vase = popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -0.5, 0, 1.0, 1.4, 0.3); P2.draw2.rect(g, -0.09, 1.2, 0.18, h); g.beginPath(); g.arc(0, 1.4 + h, 0.75, 0, 7); g.fill(); }, { w: 1.8, h: h + 2.3 }), (P) => {
      P.layer(roundPath(-0.5, 0, 1.0, 1.4, 0.3), 'rgba(190,215,200,0.85)', { depth: 0.4, rim: 0.4 });
      P.fill(C.leaf);
      P.layer((g) => { g.beginPath(); g.ellipse(0.25, 1.4 + h * 0.5, 0.3, 0.12, 0.5, 0, 7); g.fill(); }, C.leafDark, { depth: 0.15, lip: 0.2 });
      P.layer((g) => { for (let a = 0; a < 7; a++) { g.beginPath(); g.arc(Math.cos(a) * 0.38, 1.4 + h + Math.sin(a) * 0.38, 0.3, 0, 7); g.fill(); } }, bloom, { depth: 0.3, lip: 0.3 });
      P.layer(circlePath(0, 1.4 + h, 0.18), '#e8c86a', { depth: 0.15 });
    }, { parent: cabNode.userData.top, x, z: -1.8 + (i % 2) * 0.5, order: cab.order + 0.4 + i * 0.01 });
  });
  // two candles with glowing flames, and a stack of books
  [[1.9, 2.4], [2.6, 1.7]].forEach(([x, h], i) => {
    const candle = popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -0.25, 0, 0.5, h); g.beginPath(); g.ellipse(0, h + 0.35, 0.18, 0.35, 0, 0, 7); g.fill(); }, { w: 0.8, h: h + 0.8 }), (P) => {
      P.layer(rectPath(-0.25, 0, 0.5, h), '#fbf4e0', { depth: 0.4, rim: 0.3 });
      const flame = ellPath(0, h + 0.35, 0.15, 0.32); P.layer(flame, '#ffd98a', { depth: 0.2 }); neon(P, flame, '#ffb84a');
    }, { parent: cabNode.userData.top, x, z: -1.0 - i * 0.6, order: cab.order + 0.5 + i * 0.01 });
    lit(candle, 1.0);
  });
  popup(P2.shape.rect(2.2, 1.3), (P) => { P.layer(rectPath(-1.1, 0, 2.2, 0.4), C.burgundy, { depth: 0.3 }); P.layer(rectPath(-1.0, 0.4, 2.0, 0.42), C.sageDark, { depth: 0.3 }); P.layer(rectPath(-0.9, 0.82, 1.8, 0.4), '#d9c4a0', { depth: 0.3 }); }, { parent: cabNode.userData.top, x: -2.2, z: -0.6, order: cab.order + 0.45 });

  // keepsake boxes: two kraft boxes with floral lids
  [[0, 2.2, 3.6, 2.6, 61], [0.3, 1.6, 2.8, 2.0, 62]].reduce((under, [dx, h, w, d, seed], i) => {
    const node = prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { paper: H.paper, h, roof: 'flat',
      paints: { wall: (P) => { P.gradient(C.kraft, shade(C.kraft, -0.12), 0); P.layer(rectPath(0, h - 0.5, 20, 0.5), shade(C.kraft, 0.08), { depth: 0.3 }); }, roof: (P) => P.draw((g) => floral(g, -w / 2, -d, w, d, seed, '#efe2cc')) },
      print: H.cardOpts(-14.5 + dx, -2.5) });
    return popup(null, null, { node, x: under ? dx : -14.5, z: under ? -0.4 : -2.5, height: h, yaw: under ? 0.25 : 0.1, ...(under ? { parent: under.node.userData.top, order: under.handle.order + 0.3 } : {}) }) && { node, handle: { order: 0 } };
  }, null);

  // a fig tree in a woven basket
  const basketNode = prismFold([[-1.4, 0], [1.4, 0], [1.4, -2.4], [-1.4, -2.4]], { paper: H.paper, h: 2.2, roof: 'flat',
    paints: { wall: (P) => { P.fill('#c9a46a'); P.draw((g) => { g.strokeStyle = 'rgba(90,60,20,0.45)'; g.lineWidth = 0.06; for (let y = 0.2; y < 2.2; y += 0.28) { g.beginPath(); for (let x = 0; x < 12; x += 0.3) g.lineTo(x, y + ((x / 0.3) % 2 ? 0.06 : -0.06)); g.stroke(); } }); }, roof: (P) => P.fill('#4a3424') },
    print: H.cardOpts(-9.6, -10) });
  const basket = popup(null, null, { node: basketNode, x: -9.6, z: -10, height: 2.2 });
  popup(P2.fromDrawing((g) => { const r = P2.rng(81); for (let i = 0; i < 46; i++) { const a = r() * 7, rr = Math.sqrt(r()); g.save(); g.translate(Math.cos(a) * rr * 2.8, 6.5 + Math.sin(a) * rr * 3.6); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, 0.75, 0.45, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.ellipse(0, 6.5, 2.4, 3.1, 0, 0, 7); g.fill(); P2.draw2.rect(g, -0.2, 0, 0.4, 4); }, { w: 7.4, h: 11.2 }), (P) => {
    P.fill(C.leafDark);
    P.layer(rectPath(-0.15, 0, 0.3, 4.5), '#6a4a2a', { depth: 0.3 });
    const r = P2.rng(81);
    P.layer((g) => { for (let i = 0; i < 46; i++) { const a = r() * 7, rr = Math.sqrt(r()); g.save(); g.translate(Math.cos(a) * rr * 2.8, 6.5 + Math.sin(a) * rr * 3.6); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, 0.75, 0.45, 0, 0, 7); g.fill(); g.restore(); } }, C.leaf, { depth: 0.4, lip: 0.3 });
    P.layer((g) => { for (let i = 0; i < 22; i++) { const a = r() * 7, rr = Math.sqrt(r()); g.beginPath(); g.ellipse(Math.cos(a) * rr * 2.6, 6.5 + Math.sin(a) * rr * 3.3, 0.6, 0.35, r() * 6, 0, 7); g.fill(); } }, C.leafDark, { depth: 0.3, lip: 0.2 });
  }, { parent: basketNode.userData.top, x: 0, z: -1.2, order: basket.order + 0.4 });

  // the writing desk, right, with the fringed lamp, a ribbon basket, books, pencils and a vase
  const deskNode = prismFold([[-4.6, 0], [4.6, 0], [4.6, -3.6], [-4.6, -3.6]], { paper: H.paper, h: 4.6, roof: 'flat',
    paints: {
      wall: (P) => {
        P.gradient(C.woodLight, C.wood, 0.2);
        P.layer(rectPath(0.3, 3.2, 8.6, 1.1), shade(C.woodLight, 0.05), { depth: 0.5 });
        for (const x of [0.6, 4.9]) { P.layer(roundPath(x, 3.35, 3.7, 0.8, 0.1), shade(C.wood, 0.1), { depth: 0.4 }); P.layer(circlePath(x + 1.85, 3.75, 0.13), C.brass, { depth: 0.2 }); }
        P.layer((g) => { g.fillRect(0.35, 0, 0.6, 3.2); g.fillRect(8.25, 0, 0.6, 3.2); }, C.woodDark, { depth: 0.6 });
        P.layer(rectPath(0.95, 0, 7.3, 3.2), 'rgba(40,24,12,0.55)', { depth: 0.1, lip: 0 });
      },
      roof: (P) => P.gradient(shade(C.woodLight, 0.08), C.woodLight, 0.3),
    },
    print: H.cardOpts(22.5, -9.4) });
  const desk = popup(null, null, { node: deskNode, x: 22.5, z: -9.4, height: 4.6 });
  const lamp = popup(P2.fromDrawing((g) => { P2.draw2.poly(g, [[-2.2, 4.2], [2.2, 4.2], [1.2, 6.8], [-1.2, 6.8]]); P2.draw2.rect(g, -2.3, 3.6, 4.6, 0.7); P2.draw2.rect(g, -0.25, 0.6, 0.5, 3.8); P2.draw2.rect(g, -0.9, 0, 1.8, 0.7, 0.3); }, { w: 4.8, h: 7.0 }), (P) => {
    P.layer(roundPath(-0.9, 0, 1.8, 0.7, 0.3), C.brass, { depth: 0.5, rim: 0.4 });
    P.layer((g) => { g.beginPath(); g.moveTo(-0.25, 0.6); g.bezierCurveTo(-0.6, 1.6, 0.6, 2.4, -0.2, 4.2); g.lineTo(0.2, 4.2); g.bezierCurveTo(1.0, 2.4, -0.2, 1.6, 0.25, 0.6); g.closePath(); g.fill(); }, C.brass, { depth: 0.4, rim: 0.3 });
    const shadePath = polyPath([[-2.2, 4.2], [2.2, 4.2], [1.2, 6.8], [-1.2, 6.8]]);
    P.layer(shadePath, '#f6e4c4', { depth: 0.4, rim: 0.3 }); neon(P, shadePath, '#ffd690');
    P.layer((g) => { for (let x = -2.2; x < 2.2; x += 0.16) g.fillRect(x, 3.65, 0.08, 0.6); }, '#e9d4ae', { depth: 0.2, lip: 0 });   // the fringe
  }, { parent: deskNode.userData.top, x: 3.0, z: -2.4, order: desk.order + 0.5 });
  lit(lamp, 0.9);
  popup(P2.shape.roundedRect(2.6, 1.8, 0.2), (P) => {   // the wire basket of ribbon spools
    P.layer((g) => { [[-0.7, C.rose], [0, C.burgundy], [0.7, C.sageDark]].forEach(([x, c]) => { g.fillStyle = c; g.beginPath(); g.arc(x, 0.9, 0.4, 0, 7); g.fill(); }); }, '#000', { depth: 0.3 });
    P.layer((g) => { g.lineWidth = 0.05; g.strokeStyle = '#8a8a82'; for (let x = -1.2; x <= 1.2; x += 0.3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1.2); g.stroke(); } for (const y of [0.05, 0.6, 1.15]) { g.beginPath(); g.moveTo(-1.25, y); g.lineTo(1.25, y); g.stroke(); } }, '#8a8a82', { depth: 0.2, lip: 0 });
  }, { parent: deskNode.userData.top, x: -2.6, z: -2.2, order: desk.order + 0.45 });
  popup(P2.shape.rect(2.4, 1.8), (P) => { [[C.navy, 0], [C.burgundy, 0.45], ['#d9c4a0', 0.9], [C.sageDark, 1.3]].forEach(([c, y], i) => { P.layer(rectPath(-1.2 + (i % 2) * 0.1, y, 2.2, 0.42), c, { depth: 0.3 }); }); P.text(BOOKS[2], 0, 1.11, { size: 0.24, font: SERIF, weight: 700, color: C.ink, maxWidth: 1.8 }); }, { parent: deskNode.userData.top, x: -0.4, z: -1.0, order: desk.order + 0.46 });
  popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -0.45, 0, 0.9, 1.1, 0.2); for (let i = 0; i < 4; i++) P2.draw2.rect(g, -0.35 + i * 0.22, 1.0, 0.12, 1.2); }, { w: 1.0, h: 2.3 }), (P) => {
    P.layer((g) => { ['#c2475a', '#e9c46a', '#4a6fa5', '#6f9a5a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(-0.35 + i * 0.22, 1.0, 0.12, 1.2); }); }, '#000', { depth: 0.2 });
    P.layer(roundPath(-0.45, 0, 0.9, 1.1, 0.2), C.rose, { depth: 0.4 });
  }, { parent: deskNode.userData.top, x: 1.0, z: -0.6, order: desk.order + 0.47 });

  // a wicker basket of rolled papers
  const papersNode = prismFold([[-1.5, 0], [1.5, 0], [1.5, -2.6], [-1.5, -2.6]], { paper: H.paper, h: 2.4, roof: 'flat',
    paints: { wall: (P) => { P.fill('#b98e58'); P.draw((g) => { g.strokeStyle = 'rgba(90,60,20,0.5)'; g.lineWidth = 0.06; for (let x = 0; x < 12; x += 0.3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 0.2, 2.4); g.stroke(); } }); }, roof: (P) => P.fill('#4a3424') },
    print: H.cardOpts(14.5, -10.4) });
  const papers = popup(null, null, { node: papersNode, x: 14.5, z: -10.4, height: 2.4 });
  popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -1.3, 0, 2.7, 3.6); for (let i = 0; i < 6; i++) P2.draw2.rect(g, -1.3 + i * 0.45, 0, 0.47, 4.2 + (i % 3) * 0.8, 0.2); }, { w: 2.9, h: 6 }), (P) => {
    P.layer((g) => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#f3ead6', '#e9d9bc', '#f7f0e2', '#dccaa8', '#efe2c8', '#f3ead6'][i]; g.fillRect(-1.3 + i * 0.45, 0, 0.47, 4.2 + (i % 3) * 0.8); } }, '#000', { depth: 0.3, lip: 0.3 });
    P.draw((g) => { g.fillStyle = 'rgba(120,90,60,0.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(-1.09 + i * 0.45, 4.2 + (i % 3) * 0.8, 0.2, 0.1, 0, 0, 7); g.fill(); } });
  }, { parent: papersNode.userData.top, x: 0, z: -1.3, order: papers.order + 0.4 });

  // the floral armchair with a knitted throw, front right
  const upholstery = (seed) => (P) => { P.draw((g) => floral(g, -12, -12, 24, 24, seed, '#efe2cc')); P.innerShade('#3a2a1a', { alpha: 0.28, blurPx: 10 }); };
  const chairSeat = prismFold([[-3.0, 0], [3.0, 0], [3.0, -4.4], [-3.0, -4.4]], { paper: H.paper, h: 2.8, roof: 'flat', paints: { wall: upholstery(71), roof: upholstery(72) }, print: H.cardOpts(27, -2.6) });
  const chair = popup(null, null, { node: chairSeat, x: 27, z: -2.6, height: 2.8, yaw: -0.35 });
  popup(P2.shape.roundedRect(6.4, 6.2, 1.4), upholstery(73), { x: 28.2, z: -6.6, yaw: -0.35 });
  popup(P2.shape.rect(3.0, 4.2), (P) => {   // the throw over the back
    P.fill('#efe8da');
    P.draw((g) => { g.strokeStyle = 'rgba(150,130,100,0.45)'; g.lineWidth = 0.08; for (let x = -1.4; x < 1.5; x += 0.3) { g.beginPath(); for (let y = 0; y < 4.2; y += 0.25) g.lineTo(x + ((y / 0.25) % 2 ? 0.08 : -0.08), y); g.stroke(); } });
    P.layer((g) => { for (let x = -1.4; x < 1.5; x += 0.2) g.fillRect(x, -0.4, 0.06, 0.5); }, '#e3dac8', { depth: 0.1, lip: 0 });
  }, { parent: chairSeat.userData.top, x: 0.8, z: -1.4, yaw: 0, order: chair.order + 0.4 });

  // at the front: a big Digibooth strip with a lace edge, and a stack of books with a candle (fills the phone frame)
  popup(P2.shape.rect(3.4, 11.6), (P) => {
    P.fill('#fbf6ea');
    P.layer((g) => { g.fill(laceV(-1.7, 0, 11.6, -1, 0.3)); g.fill(laceV(1.7, 0, 11.6, 1, 0.3)); }, C.lace, { depth: 0.2, lip: 0.3 });
    for (let i = 0; i < 4; i++) { P.layer(rectPath(-1.25, 8.5 - i * 2.55, 2.5, 2.25), '#e9dfcc', { depth: 0.2, lip: 0 }); P.draw((g) => photo(g, -1.15, 8.6 - i * 2.55, 2.3, 2.05, 2)); }
    P.text('Digibooth', 0, 0.6, { size: 0.5, font: SERIF, italic: true, weight: 600, color: C.burgundy });
    bow(P, 0, 11.0, 0.45);
  }, { x: -19.5, z: 5.5, yaw: 0.18 });
  const stackNode = prismFold([[-2.2, 0], [2.2, 0], [2.2, -3.2], [-2.2, -3.2]], { paper: H.paper, h: 1.8, roof: 'flat',
    paints: {
      wall: (P) => { P.fill(C.burgundy); P.layer((g) => { [C.burgundy, '#d9c4a0', C.sageDark, C.navy].forEach((c, i) => { g.fillStyle = c; g.fillRect(-0.2, 0.05 + i * 0.44, 20, 0.4); }); }, '#000', { depth: 0.15, lip: 0.3 }); P.text(BOOKS[0], 2.2, 1.55, { size: 0.24, font: SERIF, weight: 700, color: '#fbf4e0' }); },
      roof: (P) => { P.fill(C.navy); P.draw((g) => { g.fillStyle = C.brassLight; g.fillRect(-1.8, -2.9, 3.6, 0.08); g.fillRect(-1.8, -0.4, 3.6, 0.08); }); P.text(BOOKS[1], 0, -1.6, { size: 0.42, font: SERIF, italic: true, weight: 600, color: C.brassLight }); },
    },
    print: H.cardOpts(-3, 10) });
  const stack = popup(null, null, { node: stackNode, x: -3, z: 10, height: 1.8, yaw: 0.25 });
  const frontCandle = popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -0.5, 0, 1.0, 1.6); g.beginPath(); g.ellipse(0, 1.95, 0.2, 0.38, 0, 0, 7); g.fill(); }, { w: 1.2, h: 2.4 }), (P) => {
    P.layer(rectPath(-0.5, 0, 1.0, 1.6), '#fbf4e0', { depth: 0.4, rim: 0.3 });
    const flame = ellPath(0, 1.95, 0.17, 0.34); P.layer(flame, '#ffd98a', { depth: 0.2 }); neon(P, flame, '#ffb84a');
  }, { parent: stackNode.userData.top, x: 0.6, z: -1.6, order: stack.order + 0.4 });
  lit(frontCandle, 1.0);
  popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -1.6, 0, 3.2, 3.6); }, { w: 3.4, h: 3.8 }), (P) => {   // a pressed-flower card
    P.fill(C.paper);
    P.draw((g) => botanical(g, -1.6, 0, 3.2, 3.6, 2));
    P.layer(rectPath(-0.6, 3.3, 1.2, 0.4), 'rgba(217,165,168,0.85)', { depth: 0.1 });
  }, { x: 10.5, z: 10.5, yaw: -0.3 });

  return {
    enter: [curtain, curtainBack],
    interactive: [booth, curtain, curtainBack, sign],
    layer: [booth, curtain, curtainBack, interior, sign],
  };
}
