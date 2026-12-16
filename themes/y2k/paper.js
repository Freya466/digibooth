// Y2K Digicam: the landing room as a pop-up paper diorama (docs/references/y2k.webp).
// The engine (js/paper/stage.js) creates the harness with settings() and calls build(H) to place the pieces.
// Design rules: docs/STYLE.md section 5. After changing anything printed here, re-bake: node tools/bake-paper.mjs y2k
//
// PAPER SPEC
// BRIEF    A glittery lilac teenage bedroom, 2003: window blinds, a poster collage, a bead curtain, a lava lamp, a CD
//          tower, a bed, a desk with a CRT, a digicam and a flip phone. In the middle a chrome booth with a neon
//          "Digicam" sign, a holographic curtain, glowing pink and blue tubes, jelly buttons and star stickers.
// SUBJECT  The booth, slightly right of centre; the reader looks at the neon sign and the curtain first.
// STOCK    glossy-looking prints on matte card: chrome is printed as grey bands, glitter as fine pale dots.
// PALETTE  walls lilac #dccbf3 / shade #c4b0e6 · carpet #cdb7ec · chrome #eef1f6 → #9aa3b5 · pink #ff4fa3 ·
//          glitter pink #ffb3d9 · neon blue #7fd6ff · baby blue #cfe3ff · ink navy #1b1f3a · shadow lilac #6c4f9e
// LIGHT    key soft pink-white #fff0fa from the window (left), cool fill #d6e4ff, lilac shadows; neon prints glow.
// LENS     fov 26, pitch 37, a wide sharp band on the booth, the desk and the bed, soft blur at the top and bottom.
// GROUND   a pastel pink-and-lilac checkerboard with glitter; a fluffy heart rug, CDs, vinyl, bottle caps, clips and
//          stars printed into the page.
// LAYOUT   back wall in three staggered panels (window + posters + strips left, CDs + "2003" middle, bead curtain,
//          CDs and leopard stars right), booth centre
//          right, bed + nightstand + lava lamp + CD tower + boombox left, desk + CRT + digicam + flip phone + keyboard +
//          pet keychain + mini printer right, a disco ball, a heart rug, vinyl, bottle caps and clips, a shopping
//          bag and a big photo strip at the front.
// MOTION   rise nearest first, staggered; the curtain folds away on Enter.
// TYPES    flat cards (walls, posters, props), prism folds (booth, bed, nightstand, desk), layered prints, glowing prints
//          (sign, tubes, lava lamp, screens) in their own colours.
// SOUND    the kit's soft paper flaps, muted with the app's sound setting.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold } from 'papercraft/lib/paperkit-3d.js';

const C = {
  carpet: '#d9b4e6', carpetB: '#cba3df', carpetC: '#e3c3ee',
  wall: '#dccbf3', wallShade: '#c4b0e6', trim: '#f3ecfc',
  chrome: '#eef1f6', chromeMid: '#c9cfdb', chromeDark: '#9aa3b5',
  pink: '#ff4fa3', pinkSoft: '#ffb3d9', blue: '#7fd6ff', baby: '#cfe3ff', lilac: '#c9b6f2', mint: '#bff2df',
  ink: '#1b1f3a', inner: '#efe6fb', white: '#fbf8ff', sun: '#fff4fb',
  photo: ['#ffc2e1', '#bfe4ff', '#d9c8ff', '#ffe0f0'], skin: '#f6d9cf', hair: '#3a2c3f',
};
const ROUND = "'Fredoka', 'Trebuchet MS', system-ui, sans-serif", LCD = "'VT323', ui-monospace, monospace";
const { shade, mix } = P2;

/** createHarness options. tall: a frame taller than wide; coarse: a touch screen (a lighter lens). */
export function settings({ tall = false, coarse = false } = {}) {
  return {
    ground: C.carpet, stock: '#f7f2fd',
    bounds: { x0: -90, x1: 90, z0: -45, z1: 45 },
    view: { pitch: 37, dist: 68, fov: 26, target: [2, 8, -6.5], ...(tall ? { closer: 1.25, subjectY: -0.1 } : {}) },
    focus: [2, 5, -6], subject: [3, -6],
    light: { key: '#fff0fa', keyIntensity: 3.0, keyDir: [-0.85, 0.95, 0.3], fill: '#d6e4ff', fillIntensity: 1.15, fillDir: [0.3, 0.55, 1.0],
             sky: '#f3ecff', ground: '#b9a3dc', skyIntensity: 0.55, leak: '#6c4f9e', shadowExtent: 45 },
    lens: { taps: coarse ? 24 : 40, ao: coarse ? 0.8 : 1.1, focusBand: 0.42, ramp: 0.34, maxBlur: 12, haze: '#eadff8', hazeAmount: 0.16, aoTint: '#5b3f8a', shadowTint: '#3a2a5c',
            tint: [1.0, 0.99, 1.02], saturation: 1.18, exposure: 0.86, contrast: 1.14, greenDesat: 0.1, vignette: 0.03 },
  };
}

/** Fonts the prints use (loaded before printing so live painting matches the bake). */
export const fonts = ['600 40px "Fredoka"', '400 40px "VT323"'];

/** Places every piece. Returns what the engine animates and hit-tests. */
export function build(H) {
  const { popup } = H;
  const rnd = P2.rng(23);

  // ---- helpers ----------------------------------------------------------------------------------------------------
  const rectPath = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
  const roundPath = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const starPts = (cx, cy, r, inner = 0.45, rot = 0) => {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + rot + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    return pts;
  };
  const starPath = (cx, cy, r, rot = 0) => { const p = new Path2D(); starPts(cx, cy, r, 0.45, rot).forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  const heartPath = (cx, cy, s) => { const p = new Path2D(); p.moveTo(cx, cy - s); p.bezierCurveTo(cx - 1.6 * s, cy, cx - 0.9 * s, cy + 1.2 * s, cx, cy + 0.5 * s); p.bezierCurveTo(cx + 0.9 * s, cy + 1.2 * s, cx + 1.6 * s, cy, cx, cy - s); return p; };
  // glitter: fine pale and pink dots over a region (shape units)
  const glitter = (P, x0, y0, w, h, n, r = rnd) => P.draw((g) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.55 ? 'rgba(255,255,255,0.75)' : (r() < 0.5 ? 'rgba(255,179,217,0.8)' : 'rgba(127,214,255,0.7)');
      g.beginPath(); g.arc(x0 + r() * w, y0 + r() * h, 0.025 + r() * 0.05, 0, 7); g.fill();
    }
  });
  // brushed chrome across x0..x1: bright and dark bands, fine streaks
  const chrome = (x0, x1, y1 = 20) => (P) => {
    P.draw((g) => {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      [[0, C.chromeMid], [0.18, C.chrome], [0.32, '#ffffff'], [0.5, C.chromeMid], [0.7, C.chrome], [0.86, C.chromeDark], [1, C.chromeMid]].forEach(([t, c]) => gr.addColorStop(t, c));
      g.fillStyle = gr; g.fillRect(x0 - 1, -1, x1 - x0 + 2, y1 + 2);
      for (let i = 0; i < 90; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(110,118,140,0.18)'; g.fillRect(x0 + rnd() * (x1 - x0), -1, 0.02 + rnd() * 0.04, y1 + 2); }
    });
    P.innerShade('#4b5470', { alpha: 0.18, blurPx: 12 });
  };
  // a neon colour that glows in its own colour (glow mask painted in colour; the card's emissive is set to white)
  const neon = (P, path, color) => P.glow((g) => { g.fillStyle = color; g.fill(path); });
  const lit = (handle) => handle.group.traverse((o) => { const ms = [].concat(o.material || []); for (const m of ms) if (m.emissiveMap) { m.emissive.set('#ffffff'); m.emissiveIntensity = 0.85; } });
  // a photobooth frame with a smiling pair (cut layers), for posters and strips
  const pair = (P, x, y, w, h, bg) => {
    P.layer(rectPath(x, y, w, h), bg, { depth: 0.25, lip: 0.4 });
    P.layer((g) => {
      for (const [dx, hc, top] of [[-0.21, C.hair, '#ffffff'], [0.21, '#6b4a3a', '#2a2f45']]) {
        const cx = x + w * (0.5 + dx);
        g.fillStyle = top; g.beginPath(); g.ellipse(cx, y, w * 0.19, h * 0.32, 0, 0, Math.PI); g.fill();
        g.fillStyle = hc; g.beginPath(); g.ellipse(cx, y + h * 0.56, w * 0.12, h * 0.2, 0, 0, 7); g.fill();
      }
    }, '#000', { depth: 0.2, lip: 0.3, shadow: 0.4 });
  };

  // a holographic CD on a wall (cut layer + rainbow sheen + hole)
  const cd = (P, x, y, R) => P.layer((g) => {
    const disc = new Path2D(); disc.arc(x, y, R, 0, 7); disc.arc(x, y, R * 0.18, 0, 7, true);
    g.save(); g.clip(disc, 'evenodd');
    const gr = g.createConicGradient ? g.createConicGradient(0.6, x, y) : null;
    if (gr) ['#dfe4ef', '#ff9fd0', '#9fe4ff', '#fff2a8', '#c9b0ff', '#dfe4ef'].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c));
    g.fillStyle = gr || '#dfe4ef'; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = R * 0.06; g.beginPath(); g.arc(x, y, R * 0.55, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(120,128,150,0.6)'; g.lineWidth = R * 0.05; g.beginPath(); g.arc(x, y, R * 0.97, 0, 7); g.stroke();
    g.restore();
  }, '#000', { depth: 0.35, rim: 0.3 });
  // a leopard-print star sticker: tan base, dark rosettes, a pink rim
  const leopardStar = (P, x, y, R, rot = 0) => P.layer((g) => {
    const st = starPath(x, y, R, rot), r = P2.rng(Math.round(x * 13 + y * 7));
    g.save(); g.clip(st);
    g.fillStyle = '#e8c79a'; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    for (let i = 0; i < 22; i++) {
      const sx = x - R + r() * 2 * R, sy = y - R + r() * 2 * R, sr = R * (0.08 + r() * 0.06);
      g.fillStyle = '#3a2a22'; g.beginPath(); g.ellipse(sx, sy, sr * 1.3, sr, r() * 3, 0, 7); g.fill();
      g.fillStyle = '#c08a50'; g.beginPath(); g.ellipse(sx, sy, sr * 0.6, sr * 0.45, r() * 3, 0, 7); g.fill();
    }
    g.lineWidth = R * 0.16; g.strokeStyle = C.pink; g.stroke(st);
    g.restore();
  }, '#000', { depth: 0.4, rim: 0.3 });
  // chrome bubble lettering (e.g. "2003"): a white outline, a navy rim, a chrome gradient and a shine
  const bubbleText = (P, t, x, y, size, fill = ['#ffffff', '#c9cfdb', '#8f98ad', '#eef1f6']) => P.draw((g) => {
    g.save(); g.translate(x, y); g.scale(1, -1);
    g.font = `700 ${size}px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = size * 0.22; g.strokeStyle = '#ffffff'; g.strokeText(t, 0, 0);
    g.lineWidth = size * 0.08; g.strokeStyle = '#5a6390'; g.strokeText(t, 0, 0);
    const gr = g.createLinearGradient(0, -size / 2, 0, size / 2); fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c));
    g.fillStyle = gr; g.fillText(t, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-size * 3, -size * 0.38, size * 6, size * 0.16);
    g.restore();
  });

  // ---- the printed ground: shaggy lilac carpet ---------------------------------------------------------------------
  H.printGround(({ g, ppu, X, Z, rnd: r, washes }) => {
    washes([C.carpet, C.carpetC, C.carpet, mix(C.carpet, C.carpetB, 0.5)]);
    // a pastel checkerboard (pink and lilac tiles, from the mockup), with thin grout and a soft gloss
    const T = 3.6;
    for (let i = Math.floor(-90 / T); i < 90 / T; i++) for (let j = Math.floor(-45 / T); j < 45 / T; j++) {
      g.fillStyle = (i + j) & 1 ? 'rgba(236,196,236,0.92)' : 'rgba(198,166,232,0.92)';
      g.fillRect(X(i * T), Z(j * T), T * ppu, T * ppu);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(X(i * T) + 0.15 * ppu, Z(j * T) + 0.15 * ppu, T * ppu * 0.5, T * ppu * 0.12);
    }
    g.strokeStyle = 'rgba(255,245,252,0.55)'; g.lineWidth = 0.06 * ppu;
    for (let i = Math.floor(-90 / T); i < 90 / T; i++) { g.beginPath(); g.moveTo(X(i * T), Z(-45)); g.lineTo(X(i * T), Z(45)); g.stroke(); }
    for (let j = Math.floor(-45 / T); j < 45 / T; j++) { g.beginPath(); g.moveTo(X(-90), Z(j * T)); g.lineTo(X(90), Z(j * T)); g.stroke(); }
    for (let k = 0; k < 4000; k++) {   // glitter and a little paper fleck
      const x = -90 + r() * 180, z = -45 + r() * 90, rr = (0.025 + r() * 0.05) * ppu, t = r();
      g.fillStyle = t < 0.35 ? 'rgba(150,120,200,0.18)' : t < 0.8 ? 'rgba(255,250,255,0.55)' : 'rgba(255,150,205,0.55)';
      g.beginPath(); g.arc(X(x), Z(z), rr, 0, 7); g.fill();
    }
    // window light from the left
    g.fillStyle = 'rgba(255,244,251,0.35)';
    g.beginPath(); g.moveTo(X(-36), Z(-13)); g.lineTo(X(-26), Z(-13)); g.lineTo(X(-16), Z(0)); g.lineTo(X(-27), Z(0)); g.closePath(); g.fill();
    // a fluffy pink heart rug at the front left
    { const cx = X(-5.5), cz = Z(3.0), s = 3.0 * ppu;
      const heart = () => { g.beginPath(); g.moveTo(cx, cz + s * 0.9); g.bezierCurveTo(cx - s * 1.5, cz - s * 0.1, cx - s * 0.75, cz - s * 1.15, cx, cz - s * 0.45); g.bezierCurveTo(cx + s * 0.75, cz - s * 1.15, cx + s * 1.5, cz - s * 0.1, cx, cz + s * 0.9); g.closePath(); };
      g.shadowColor = 'rgba(70,40,110,0.25)'; g.shadowBlur = 0.3 * ppu; heart(); g.fillStyle = '#ffb8dc'; g.fill(); g.shadowColor = 'transparent';
      g.save(); heart(); g.clip();
      for (let k = 0; k < 2200; k++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.45)' : 'rgba(230,80,160,0.25)'; g.beginPath(); g.arc(cx + (r() - 0.5) * 3.2 * s, cz + (r() - 0.6) * 2.2 * s, (0.04 + r() * 0.06) * ppu, 0, 7); g.fill(); }
      g.restore(); g.lineWidth = 0.12 * ppu; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.setLineDash([0.2 * ppu, 0.18 * ppu]); heart(); g.stroke(); g.setLineDash([]); }
    // CDs on the floor
    for (const [x, z] of [[-6, 6.5], [-3.6, 7.6]]) {
      const cx = X(x), cz = Z(z), R = 1.1 * ppu;
      const gr = g.createConicGradient ? g.createConicGradient(0.7, cx, cz) : null;
      if (gr) { ['#e8ecf5', '#ffc6e5', '#c9f0ff', '#f3f5fa', '#d9c8ff', '#e8ecf5'].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = '#e8ecf5';
      g.shadowColor = 'rgba(70,40,110,0.3)'; g.shadowBlur = 0.25 * ppu; g.shadowOffsetY = 0.08 * ppu;
      g.beginPath(); g.arc(cx, cz, R, 0, 7); g.fill(); g.shadowColor = 'transparent';
      g.fillStyle = C.carpet; g.beginPath(); g.arc(cx, cz, R * 0.16, 0, 7); g.fill();
    }
    // loose star stickers
    for (const [x, z, s, c] of [[8.5, 5.5, 0.5, C.pink], [12, 8, 0.4, C.blue], [-12, 9, 0.45, C.pinkSoft], [4, 10, 0.35, '#fff3a8']]) {
      g.fillStyle = c; g.beginPath(); starPts(X(x), Z(z), s * ppu, 0.45, r()).forEach(([px, pz], i) => (i ? g.lineTo(px, pz) : g.moveTo(px, pz))); g.closePath(); g.fill();
    }
    // a pink vinyl record half out of its sleeve
    { const cx = X(7.5), cz = Z(9.2), R = 1.5 * ppu;
      g.fillStyle = '#cfe3ff'; g.shadowColor = 'rgba(70,40,110,0.3)'; g.shadowBlur = 0.2 * ppu; g.fillRect(cx - 0.4 * R, cz - R, 2 * R, 2 * R); g.shadowColor = 'transparent';
      g.fillStyle = '#ff7fbf'; g.beginPath(); g.arc(cx + 0.6 * R, cz, R * 0.55, 0, 7); g.fill();
      g.fillStyle = '#26223a'; g.beginPath(); g.arc(cx - 0.4 * R, cz, R * 0.95, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1; for (let k = 3; k < 9; k++) { g.beginPath(); g.arc(cx - 0.4 * R, cz, R * k / 10, 0, 7); g.stroke(); }
      g.fillStyle = '#ff7fbf'; g.beginPath(); g.arc(cx - 0.4 * R, cz, R * 0.3, 0, 7); g.fill(); }
    // bottle caps with made-up sodas
    [[13.2, 8.6, '#ff4fa3', 'fizz'], [14.9, 9.6, '#7fd6ff', 'pop!'], [12.4, 10.3, '#fff3a8', 'yum']].forEach(([x, z, c, t]) => {
      const cx = X(x), cz = Z(z), R = 0.55 * ppu;
      g.fillStyle = '#c9cfdb'; g.beginPath(); for (let k = 0; k < 42; k++) { const a = (k / 42) * Math.PI * 2, rr = k % 2 ? R : R * 1.1; g.lineTo(cx + Math.cos(a) * rr, cz + Math.sin(a) * rr); } g.closePath(); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(cx, cz, R * 0.85, 0, 7); g.fill();
      g.fillStyle = '#1b1f3a'; g.font = `600 ${0.36 * ppu}px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, cx, cz);
    });
    // butterfly hair clips
    [[0.5, 3.6, '#7fd6ff', 0.3], [2.2, 5.0, '#ffb3d9', -0.5], [-0.8, 6.2, '#c9b6f2', 1.1]].forEach(([x, z, c, a]) => {
      g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.fillStyle = c;
      for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 0.22 * ppu, -0.08 * ppu, 0.22 * ppu, 0.28 * ppu, sx * 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(sx * 0.16 * ppu, 0.2 * ppu, 0.13 * ppu, 0.17 * ppu, -sx * 0.4, 0, 7); g.fill(); }
      g.fillStyle = '#ffffff'; g.fillRect(-0.03 * ppu, -0.3 * ppu, 0.06 * ppu, 0.6 * ppu); g.restore();
    });
  });

  // ---- the back wall: three staggered panels -----------------------------------------------------------------------
  const WALL_H = 48;
  const wallPaint = (w, seed) => (P) => {
    P.gradient(shade(C.wall, 0.03), shade(C.wall, -0.04), 0.35); P.felt(0.06);
    glitter(P, -w / 2, 0, w, WALL_H, Math.round(w * 22), P2.rng(seed));
    P.layer(rectPath(-w / 2, 0, w, 1.0), C.trim, { depth: 0.5 });   // skirting
    P.innerShade('#5b3f8a', { alpha: 0.12, blurPx: 14 });
  };
  popup(P2.shape.rect(26, WALL_H), (P) => {
    wallPaint(26, 3)(P);
    // the window with blinds: a frame, a pale sky, slats as one cut layer
    P.layer(roundPath(-11.6, 4.2, 10.4, 15.6, 0.3), C.trim, { depth: 1.0, rim: 0.4 });
    P.layer(rectPath(-11, 4.8, 9.2, 14.4), C.baby, { depth: 0.3 });
    P.layer((g) => { for (let i = 0; i < 18; i++) g.fillRect(-11, 5.0 + i * 0.8, 9.2, 0.55); }, '#f7f9ff', { depth: 0.25, lip: 0.6, shadow: 0.5 });
    P.layer(rectPath(-11.8, 3.6, 10.8, 0.7), C.trim, { depth: 0.8 });   // sill
    // a poster collage pinned to the wall, washi tape on the corners
    const px = 1.5, py = 9.5;
    P.layer(rectPath(px, py, 8.2, 10.6), '#ffffff', { depth: 0.6 });
    [[px + 0.4, py + 5.6, 3.6, 4.6, C.photo[0]], [px + 4.2, py + 6.0, 3.6, 4.2, C.photo[1]], [px + 0.4, py + 0.5, 3.6, 4.7, C.photo[2]], [px + 4.2, py + 0.5, 3.6, 5.1, C.photo[3]]]
      .forEach(([x, y, w, h, c]) => pair(P, x, y, w, h, c));
    P.layer((g) => { g.save(); g.translate(px, py + 10.6); g.rotate(-0.5); g.fillRect(-0.9, -0.3, 1.8, 0.6); g.restore(); g.save(); g.translate(px + 8.2, py + 10.6); g.rotate(0.5); g.fillRect(-0.9, -0.3, 1.8, 0.6); g.restore(); }, 'rgba(255,160,210,0.85)', { depth: 0.2, lip: 0.3 });
    P.layer(starPath(px + 7.6, py + 0.4, 0.9, 0.2), C.pink, { depth: 0.4 });
    // two photo strips taped beside the poster, and a leopard star
    for (const [sx, sy, rot] of [[10.6, 12.2, 0.05], [12.1, 13.4, -0.06]]) {
      P.layer(rectPath(sx - 0.7, sy, 1.4, 6.8), '#ffffff', { depth: 0.4 });
      for (let i = 0; i < 3; i++) pair(P, sx - 0.55, sy + 4.6 - i * 2.2, 1.1, 1.9, C.photo[(i + Math.round(sx)) % 4]);
      P.layer(rectPath(sx - 0.5, sy + 6.6, 1.0, 0.45), 'rgba(127,214,255,0.8)', { depth: 0.15, lip: 0.2 });
    }
    leopardStar(P, 0.2, 21.6, 1.1, 0.3);
  }, { x: -24, z: -14, yaw: 0, res: 0.75 });

  popup(P2.shape.rect(22, WALL_H), (P) => {
    wallPaint(22, 5)(P);
    cd(P, -8.6, 19.6, 1.25); cd(P, -6.4, 17.6, 1.05); cd(P, -9.2, 16.0, 0.95);
    bubbleText(P, '2003', -7.6, 13.0, 1.7);
    leopardStar(P, -9.4, 10.0, 1.3, 0.2);
    P.layer(rectPath(-7.6, 6.0, 2.4, 2.9), '#ffffff', { depth: 0.4 }); pair(P, -7.4, 6.6, 2.0, 2.1, C.photo[1]);
    P.layer(rectPath(-7.0, 8.65, 1.2, 0.45), 'rgba(255,160,210,0.85)', { depth: 0.15, lip: 0.2 });
  }, { x: 0, z: -15.2, yaw: 0, effects: 0, res: 0.6 });
  for (const [x, z, w, s] of [[-55, -14.6, 36, 7], [57, -14.8, 34, 9]]) popup(P2.shape.rect(w, WALL_H), wallPaint(w, s), { x, z, yaw: 0, effects: 0, res: 0.4 });

  // right panel: a second window behind a bead curtain, and a butterfly and a heart sticker
  popup(P2.shape.rect(30, WALL_H), (P) => {
    wallPaint(30, 11)(P);
    P.layer(roundPath(-4.5, 4.2, 12, 15.6, 0.3), C.trim, { depth: 1.0, rim: 0.4 });
    P.layer(rectPath(-3.9, 4.8, 10.8, 14.4), C.baby, { depth: 0.3 });
    P.layer((g) => { g.fillRect(1.35, 4.8, 0.3, 14.4); g.fillRect(-3.9, 11.8, 10.8, 0.3); }, C.trim, { depth: 0.4 });
    // bead strands: dots in pink, lilac and blue hanging from a rod
    P.layer(rectPath(-5.5, 20.2, 14, 0.35), C.chromeDark, { depth: 0.5 });
    P.layer((g) => {
      const cols = [C.pink, C.lilac, C.blue, C.pinkSoft];
      for (let s = 0; s < 22; s++) {
        const x = -5 + s * 0.62, len = 9 + ((s * 7) % 5) * 1.6;
        for (let k = 0; k < len / 0.55; k++) { g.fillStyle = cols[(s + k) % 4]; g.beginPath(); g.arc(x + Math.sin(k * 0.5 + s) * 0.06, 20 - k * 0.55, 0.16, 0, 7); g.fill(); }
      }
    }, '#000', { depth: 0.25, lip: 0.6, shadow: 0.7 });
    // butterfly
    P.layer((g) => { for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(-10 + sx * 0.75, 15.6, 0.8, 1.05, sx * 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(-10 + sx * 0.6, 14.4, 0.55, 0.7, -sx * 0.4, 0, 7); g.fill(); } }, C.blue, { depth: 0.5 });
    P.layer(rectPath(-10.1, 13.8, 0.2, 2.6), C.ink, { depth: 0.2 });
    P.layer(heartPath(-12.8, 9.5, 0.9), C.pink, { depth: 0.5 });
    P.text('<3', -12.8, 8.0, { size: 0.6, font: ROUND, weight: 600, color: C.ink });
    cd(P, -13.4, 19.8, 1.15); cd(P, -10.8, 20.2, 1.15); cd(P, -8.2, 19.8, 1.15);
    bubbleText(P, 'xoxo 2003', -10.6, 12.3, 1.05, ['#ffe1f0', '#ff8cc6', '#e0388f']);
    leopardStar(P, -14, 15.6, 1.2, -0.3); leopardStar(P, -6.9, 8.4, 0.95, 0.5);
  }, { x: 25, z: -14.2, yaw: 0, res: 0.75 });

  // ---- the booth: a chrome prism fold with a cut opening; interior, curtain, tubes and the neon sign ----------------
  const BW = 11.4, BD = 7.6, BH = 17, bev = 1.0;
  const BX = 2.5, BZ = -4.2;
  const foot = [[-BW / 2 + bev, 0], [BW / 2 - bev, 0], [BW / 2, -bev], [BW / 2, -BD + bev], [BW / 2 - bev, -BD], [-BW / 2 + bev, -BD], [-BW / 2, -BD + bev], [-BW / 2, -bev]];
  const FRONT = BW - 2 * bev;
  const OPEN = { x0: 4.6, x1: 8.8, y0: 0.6, y1: 14.6 };
  const stickers = (P, x0, x1, n, seed) => {
    const r = P2.rng(seed), cols = [C.pink, C.blue, C.lilac, C.pinkSoft, '#fff3a8'];
    P.layer((g) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fill(starPath(x0 + r() * (x1 - x0), 1.2 + r() * 13.5, 0.35 + r() * 0.4, r())); } }, '#000', { depth: 0.35, lip: 0.6 });
  };
  const boothFront = (P) => {
    chrome(0, FRONT, BH)(P);
    // the little screen (glows blue), coin slot, jelly buttons START / FLASH / PRINT
    P.layer(roundPath(0.9, 10.6, 2.9, 2.3, 0.25), C.chromeDark, { depth: 0.8, rim: 0.4 });
    const scr = roundPath(1.15, 10.85, 2.4, 1.8, 0.2);
    P.layer(scr, C.blue, { depth: 0.3 }); neon(P, scr, '#5fc8ff');
    P.text('REC', 1.7, 12.3, { size: 0.34, font: LCD, weight: 400, color: '#ff3b7a', align: 'left' });
    [['START', '#7be3a4', 8.9], ['FLASH', '#ffd36b', 7.7], ['PRINT', C.pink, 6.5]].forEach(([t, c, y]) => {
      P.layer(roundPath(1.0, y, 2.7, 0.95, 0.47), c, { depth: 0.9, rim: 0.5 });
      P.layer(roundPath(1.25, y + 0.55, 2.2, 0.28, 0.14), 'rgba(255,255,255,0.65)', { depth: 0.1, shadow: 0, lip: 0 });
      P.text(t, 2.35, y + 0.47, { size: 0.42, font: ROUND, weight: 600, color: shade(c, -0.55) });
    });
    // print slot with a strip peeking out
    P.layer(roundPath(1.0, 3.2, 2.7, 1.3, 0.2), C.chromeDark, { depth: 0.8 });
    P.layer(rectPath(1.25, 3.85, 2.2, 0.3), '#2a2f45', { depth: 0.3, lip: 0.2 });
    P.layer(rectPath(1.75, 2.3, 1.2, 1.7), C.white, { depth: 0.5 });
    P.layer((g) => { for (let i = 0; i < 2; i++) { g.fillStyle = C.photo[i]; g.fillRect(1.85, 2.45 + i * 0.75, 1.0, 0.62); } }, '#000', { depth: 0.15, lip: 0.2 });
    P.layer((g) => { [[0.55, 14.2, 0.45, C.pink], [3.85, 13.9, 0.35, C.blue], [3.9, 5.6, 0.4, C.lilac], [0.6, 1.4, 0.38, C.pinkSoft], [3.95, 1.3, 0.3, '#fff3a8']]
      .forEach(([x, y, r, c], i) => { g.fillStyle = c; g.fill(starPath(x, y, r, i * 0.7)); }); }, '#000', { depth: 0.35, lip: 0.6 });
    P.layer(rectPath(0, 15.6, FRONT, 0.14), C.chromeDark, { depth: 0.2, lip: 0 });
  };
  const boothSide = (len) => (P) => { chrome(0, len, BH)(P); stickers(P, 0.4, len - 0.4, Math.round(len * 1.2), Math.round(len * 10)); P.layer(rectPath(0, 15.6, len, 0.14), C.chromeDark, { depth: 0.2, lip: 0 }); };
  const side = boothSide(BD - 2 * bev), corner = boothSide(Math.SQRT2 * bev), back = boothSide(FRONT);
  const boothNode = prismFold(foot, {
    paper: H.paper, h: BH, roof: 'flat',
    paints: { wall: [boothFront, corner, side, corner, back, corner, side, corner], roof: chrome(-BW / 2, BW / 2, BD) },
    holes: { 0: [[[OPEN.x0, OPEN.y0], [OPEN.x1, OPEN.y0], [OPEN.x1, OPEN.y1], [OPEN.x0, OPEN.y1]]] },
    print: H.cardOpts(BX, BZ),
  });
  const booth = popup(null, null, { node: boothNode, x: BX, z: BZ, height: BH });
  const openX = BX - FRONT / 2 + (OPEN.x0 + OPEN.x1) / 2;

  // the interior: pale lilac with a lens, a ring light and a star
  const interior = popup(P2.shape.rect(5.6, 14.4), (P) => {
    P.gradient(shade(C.inner, 0.03), shade(C.inner, -0.08), 0);
    P.layer(roundPath(-1.5, 6.3, 3.0, 2.3, 0.3), '#2a2f45', { depth: 0.6 });
    const ring = new Path2D(); ring.arc(0, 9.6, 0.75, 0, 7); ring.arc(0, 9.6, 0.5, 0, 7, true);
    P.layer(ring, '#ffffff', { depth: 0.3 }); neon(P, ring, '#ffe9f6');
    P.layer((g) => { g.beginPath(); g.arc(0, 9.6, 0.3, 0, 7); g.fill(); }, '#1b1f3a', { depth: 0.4 });
    P.layer(rectPath(-2.6, 3.0, 5.2, 0.9), shade(C.inner, -0.12), { depth: 0.6 });
  }, { x: openX - 0.4, z: BZ - BD + 1.2, yaw: 0, order: booth.order + 0.5 });
  lit(interior);

  // the holographic curtain: two cards with iridescent pleats; it folds away on Enter
  const curtainPts = (w, h) => [[-w / 2, 0.25], [w / 2, 0.15], [w / 2, h], [-w / 2, h]];
  const holo = (k) => (P) => {
    P.draw((g) => {
      const gr = g.createLinearGradient(-1.4, 0, 1.4, 14);
      [[0, '#e9d9ff'], [0.25, '#ffd1ea'], [0.5, '#cdeeff'], [0.75, '#f3ddff'], [1, '#d4f5ec']].forEach(([t, c]) => gr.addColorStop(t, shade(c, k)));
      g.fillStyle = gr; g.fillRect(-2, -1, 4, 16);
    });
    P.layer((g) => { for (let i = -3; i <= 3; i++) g.fillRect(i * 0.62 - 0.1, 0, 0.2, 14); }, 'rgba(255,255,255,0.7)', { depth: 0.3, lip: 0.6, shadow: 0.5 });
    P.layer((g) => { for (let i = -3; i <= 3; i++) g.fillRect(i * 0.62 + 0.14, 0, 0.12, 14); }, 'rgba(120,100,180,0.35)', { depth: 0.2, lip: 0, shadow: 0.3 });
  };
  const curtainBack = popup(curtainPts(2.6, 13.8), holo(-0.06), { x: openX + 1.1, z: BZ - 0.9, yaw: 0, order: booth.order + 0.7 });
  const curtain = popup(curtainPts(2.4, 13.9), holo(0.02), { x: openX + 0.75, z: BZ - 0.55, yaw: 0, order: booth.order + 0.6 });

  // glowing tubes at the front corners: pink over blue, ribbed
  const tubes = [];
  for (const tx of [BX - BW / 2 + 0.2, BX + BW / 2 - 0.2]) {
    const t = popup(P2.shape.roundedRect(1.5, 15.4, 0.7), (P) => {
      P.fill(C.chromeMid);
      const top = roundPath(-0.6, 7.9, 1.2, 7.0, 0.55), low = roundPath(-0.6, 0.6, 1.2, 7.0, 0.55);
      P.layer(top, '#ff86c2', { depth: 0.4 }); P.layer(low, '#86d6ff', { depth: 0.4 });
      P.layer((g) => { for (let i = 0; i < 26; i++) g.fillRect(-0.6, 0.9 + i * 0.55, 1.2, 0.07); }, 'rgba(255,255,255,0.55)', { depth: 0.1, shadow: 0, lip: 0 });
      neon(P, top, '#ff4fa3'); neon(P, low, '#3fbfff');
    }, { x: tx, z: BZ + 0.15, yaw: 0, order: booth.order + 0.3, effects: 1 });
    lit(t); tubes.push(t);
  }

  // the neon sign on the roof: a rounded plate with "Digicam", two neon stars
  const sign = popup(P2.fromDrawing((g) => {
    P2.draw2.rect(g, -4.6, 0.6, 9.2, 3.4, 0.8); P2.draw2.rect(g, -0.4, 0, 0.8, 1);
    P2.draw2.poly(g, starPts(-5.2, 3.9, 1.7, 0.45, 0.2)); P2.draw2.poly(g, starPts(5.3, 4.1, 1.9, 0.45, -0.2));
  }, { w: 14, h: 6.2 }), (P) => {
    P.fill(C.chromeMid);
    const plate = roundPath(-4.3, 0.9, 8.6, 2.8, 0.6);
    P.layer(plate, '#f5f8ff', { depth: 0.6, rim: 0.4 });
    for (const [x, y, r, c] of [[-5.2, 3.9, 1.5, C.pink], [5.3, 4.1, 1.7, C.blue]]) {
      const s = starPath(x, y, r, x < 0 ? 0.2 : -0.2); P.layer(s, c, { depth: 0.6 }); neon(P, s, c);
    }
    P.text('Digicam', 0, 2.55, { size: 1.45, font: ROUND, weight: 600, color: C.pink });
    P.text('PHOTOBOOTH', 0, 1.35, { size: 0.55, font: ROUND, weight: 600, color: '#3a7fd0' });
    neon(P, roundPath(-4.3, 0.9, 8.6, 0.12, 0.06), C.pink);
  }, { parent: boothNode.userData.top, x: 0, z: -2.5, order: booth.order + 0.8 });
  lit(sign);

  // ---- props ---------------------------------------------------------------------------------------------------------
  // the bed against the left wall: a glitter blanket, a pillow, a headboard
  const bedNode = prismFold([[-6, 0], [6, 0], [6, -7], [-6, -7]], { paper: H.paper, h: 3.2, roof: 'flat',
    paints: { wall: (P) => { P.gradient('#d9c4f5', '#b89be3', 0); glitter(P, -8, 0, 16, 3.2, 120); P.felt(0.3); },
              roof: (P) => { P.gradient('#e3d2f8', '#cdb4f0', 0.3); glitter(P, -6, -7, 12, 7, 260); P.layer(rectPath(-6, -2.2, 12, 0.5), C.pinkSoft, { depth: 0.4 }); } },
    print: H.cardOpts(-31, -4) });
  const bed = popup(null, null, { node: bedNode, x: -31, z: -4, height: 3.2 });
  popup(P2.shape.roundedRect(5.2, 2.0, 0.8), (P) => { P.fill('#fff6fb'); P.layer(heartPath(0, 1.0, 0.4), C.pink, { depth: 0.3 }); }, { parent: bedNode.userData.top, x: 0, z: -5.6, order: bed.order + 0.5 });
  popup(P2.shape.roundedRect(13, 7.5, 1.2), (P) => { P.gradient('#f3ecfc', '#d8c6f2', 0); P.layer(roundPath(-5.8, 1.2, 11.6, 5.4, 0.9), C.lilac, { depth: 0.6, rim: 0.4 }); glitter(P, -6, 1, 12, 6, 160); }, { x: -31, z: -11.5, yaw: 0 });

  // nightstand with a lava lamp, and a CD tower
  const standNode = prismFold([[-2, 0], [2, 0], [2, -3.4], [-2, -3.4]], { paper: H.paper, h: 4.2, roof: 'flat',
    paints: { wall: (P) => { P.gradient('#fbf7ff', '#e2d5f5', 0.6); P.layer(roundPath(0.4, 1.4, 3.2, 1.6, 0.2), '#f0e8fb', { depth: 0.6 }); P.layer(rectPath(1.6, 2.1, 0.8, 0.2), C.chromeDark, { depth: 0.3 }); }, roof: (P) => P.fill('#fbf7ff') },
    print: H.cardOpts(-21, -9) });
  const stand = popup(null, null, { node: standNode, x: -21, z: -9, height: 4.2 });
  const lava = popup(P2.fromDrawing((g) => { P2.draw2.poly(g, [[-1, 0], [1, 0], [0.45, 1.6], [0.9, 5.6], [0.5, 6.4], [-0.5, 6.4], [-0.9, 5.6], [-0.45, 1.6]]); }, { w: 2.2, h: 6.6 }), (P) => {
    P.fill(C.chromeMid);
    const glass = new Path2D(); [[0.45, 1.6], [0.85, 5.5], [0.5, 6.3], [-0.5, 6.3], [-0.85, 5.5], [-0.45, 1.6]].forEach(([x, y], i) => (i ? glass.lineTo(x, y) : glass.moveTo(x, y))); glass.closePath();
    P.layer(glass, '#ffd0ea', { depth: 0.3 });
    const blobs = new Path2D(); for (const [x, y, rx, ry] of [[0, 2.4, 0.35, 0.5], [0.15, 3.8, 0.3, 0.55], [-0.15, 5.2, 0.32, 0.4]]) { blobs.moveTo(x + rx, y); blobs.ellipse(x, y, rx, ry, 0, 0, 7); }
    P.layer(blobs, C.pink, { depth: 0.3 }); neon(P, glass, '#ff9fcf'); neon(P, blobs, '#ff3d9a');
    P.layer((g) => { g.beginPath(); g.moveTo(-1, 0); g.lineTo(1, 0); g.lineTo(0.45, 1.6); g.lineTo(-0.45, 1.6); g.closePath(); g.fill(); }, C.chromeDark, { depth: 0.5, rim: 0.3 });
  }, { parent: standNode.userData.top, x: -0.6, z: -1.2, order: stand.order + 0.5 });
  lit(lava);

  popup(P2.shape.rect(3.2, 11), (P) => {
    P.fill(C.chromeMid);
    P.layer((g) => { for (let i = 0; i < 4; i++) g.fillRect(-1.6, 0.4 + i * 2.65, 3.2, 0.18); }, C.chromeDark, { depth: 0.4 });
    P.layer((g) => { const cs = [C.pink, C.baby, C.lilac, '#2a2f45', C.mint, C.pinkSoft, '#fff3a8', C.blue]; let k = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { g.fillStyle = cs[(k++ * 5) % cs.length]; g.fillRect(-1.4 + j * 0.31, 0.6 + i * 2.65, 0.25, 2.2); } }, '#000', { depth: 0.25, lip: 0.4 });
  }, { x: -14.5, z: -9.5 });

  // the desk on the right: a CRT with a glowing screen, a digicam, a flip phone, a card reader
  const deskNode = prismFold([[-6, 0], [6, 0], [6, -5], [-6, -5]], { paper: H.paper, h: 5.4, roof: 'flat',
    paints: { wall: (P) => { P.gradient('#fbf8ff', '#e3d8f3', 0.6); P.layer(roundPath(-4.4, 2.6, 3.2, 1.6, 0.2), '#f1eafb', { depth: 0.5 }); }, roof: (P) => { P.gradient('#ffffff', '#efe8f8', 0.3); } },
    print: H.cardOpts(22, -7) });
  const desk = popup(null, null, { node: deskNode, x: 22, z: -7, height: 5.4 });
  const crt = popup(P2.shape.roundedRect(5.6, 5.0, 0.7), (P) => {
    P.gradient('#f2f0ea', '#d8d4c8', 0.8);
    const scr = roundPath(-2.1, 1.4, 4.2, 3.0, 0.5);
    P.layer(roundPath(-2.4, 1.1, 4.8, 3.6, 0.6), '#c8c3b6', { depth: 0.6 });
    P.layer(scr, '#bfe8ff', { depth: 0.3 }); neon(P, scr, '#8fdcff');
    P.layer(roundPath(-1.6, 3.5, 3.2, 0.7, 0.1), C.lilac, { depth: 0.2, lip: 0.3 });
    P.text('on the internet', 0, 2.6, { size: 0.42, font: LCD, weight: 400, color: C.ink });
    P.layer(heartPath(0, 1.9, 0.25), C.pink, { depth: 0.2 });
  }, { parent: deskNode.userData.top, x: 2.8, z: -3.0, order: desk.order + 0.5 });
  lit(crt);
  const digicam = popup(P2.shape.roundedRect(2.6, 1.7, 0.35), (P) => {
    P.gradient('#f1f3f8', '#aeb5c6', 0.3);
    P.layer((g) => { g.beginPath(); g.arc(0.3, 0.85, 0.62, 0, 7); g.fill(); }, '#8a92a6', { depth: 0.6, rim: 0.4 });
    P.layer((g) => { g.beginPath(); g.arc(0.3, 0.85, 0.38, 0, 7); g.fill(); }, '#22263a', { depth: 0.4 });
    P.layer(rectPath(-1.1, 1.15, 0.6, 0.35), '#ffffff', { depth: 0.2 });
    P.layer(rectPath(0.9, 1.75, 0.4, 0.15), '#c9cfdb', { depth: 0.3 });
  }, { parent: deskNode.userData.top, x: -3.6, z: -1.6, order: desk.order + 0.6 });
  const phone = popup(P2.shape.roundedRect(1.1, 2.8, 0.35), (P) => {
    P.gradient(C.pinkSoft, '#e98bbd', 0.3);
    const s = roundPath(-0.38, 1.55, 0.76, 0.95, 0.12); P.layer(s, '#bfe8ff', { depth: 0.3 }); neon(P, s, '#9fe0ff');
    P.layer((g) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { g.beginPath(); g.arc(-0.27 + c * 0.27, 0.35 + r * 0.32, 0.09, 0, 7); g.fill(); } }, '#fff6fb', { depth: 0.2 });
    P.layer(heartPath(0, 2.75, 0.12), C.pink, { depth: 0.2 });
  }, { parent: deskNode.userData.top, x: -0.9, z: -1.2, order: desk.order + 0.65 });
  lit(phone);
  // a keyboard at the front of the desk, a pet keychain and a pink mini photo printer
  popup(P2.shape.roundedRect(4.4, 0.9, 0.2), (P) => {
    P.gradient('#f4f2ec', '#d6d2c6', 0.4);
    P.layer((g) => { for (let rr = 0; rr < 2; rr++) for (let c = 0; c < 12; c++) g.fillRect(-2.0 + c * 0.335, 0.12 + rr * 0.36, 0.27, 0.27); }, '#ffffff', { depth: 0.25, lip: 0.3 });
  }, { parent: deskNode.userData.top, x: 2.8, z: -0.7, order: desk.order + 0.7 });
  popup(P2.fromDrawing((g) => P2.draw2.ell(g, 0, 0.75, 0.62, 0.75), { w: 1.4, h: 1.6 }), (P) => {
    P.gradient('#bff2df', '#7fd6b8', 0.3);
    const s = roundPath(-0.32, 0.55, 0.64, 0.5, 0.1); P.layer(s, '#d8f7ff', { depth: 0.2 });
    P.layer((g) => { g.beginPath(); g.arc(-0.12, 0.82, 0.06, 0, 7); g.arc(0.12, 0.82, 0.06, 0, 7); g.fill(); }, C.ink, { depth: 0.05, lip: 0 });
    P.layer((g) => { for (const x of [-0.25, 0, 0.25]) { g.beginPath(); g.arc(x, 0.3, 0.08, 0, 7); g.fill(); } }, C.pink, { depth: 0.2 });
  }, { parent: deskNode.userData.top, x: -5.2, z: -0.6, order: desk.order + 0.72 });
  popup(P2.shape.roundedRect(2.0, 1.2, 0.3), (P) => {
    P.gradient(C.pinkSoft, '#f07ab6', 0.3);
    P.layer(rectPath(-0.7, 0.75, 1.4, 0.12), C.ink, { depth: 0.2 });
    P.layer(rectPath(-0.45, 0.85, 0.9, 0.9), C.white, { depth: 0.3 });
    pair(P, -0.36, 1.0, 0.72, 0.6, C.photo[2]);
    P.layer(heartPath(0.65, 0.35, 0.12), '#ffffff', { depth: 0.2 });
  }, { parent: deskNode.userData.top, x: 5.3, z: -1.0, order: desk.order + 0.74 });

  // a chrome boombox on the floor by the bed, and a mirror disco ball in front of the desk
  popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -2.6, 0, 5.2, 2.9, 0.5); P2.draw2.rect(g, -1.6, 2.7, 3.2, 0.6, 0.25); }, { w: 5.4, h: 3.4 }), (P) => {
    chrome(-2.6, 2.6, 3.4)(P);
    P.layer(rectPath(-1.4, 2.85, 2.8, 0.25), C.chromeMid, { depth: 0.3 });   // the handle's gap reads as a bar
    for (const x of [-1.6, 1.6]) {
      P.layer((g) => { g.beginPath(); g.arc(x, 1.3, 0.85, 0, 7); g.fill(); }, '#5a6390', { depth: 0.6, rim: 0.4 });
      P.layer((g) => { g.beginPath(); g.arc(x, 1.3, 0.5, 0, 7); g.fill(); }, '#2a2f45', { depth: 0.3 });
      P.layer((g) => { g.beginPath(); g.arc(x, 1.3, 0.16, 0, 7); g.fill(); }, C.chromeMid, { depth: 0.2 });
    }
    P.layer(roundPath(-0.6, 1.5, 1.2, 0.75, 0.1), '#3a3f58', { depth: 0.4 });
    const lcd = roundPath(-0.5, 1.6, 1.0, 0.55, 0.08); P.layer(lcd, '#bfe8ff', { depth: 0.1 }); neon(P, lcd, '#8fdcff');
    P.layer((g) => { for (let i = 0; i < 4; i++) g.fillRect(-0.55 + i * 0.3, 0.55, 0.2, 0.35); }, C.pink, { depth: 0.3 });
  }, { x: -11.5, z: 0.8, yaw: 0.12 });
  const DR = 2.3, DY = DR + 0.15;   // the ball's radius and centre height
  const disco = popup(P2.fromDrawing((g) => { P2.draw2.ell(g, 0, DY, DR, DR); P2.draw2.rect(g, -0.3, DY + DR - 0.15, 0.6, 0.5); }, { w: 2 * DR + 0.2, h: DY + DR + 0.5 }), (P) => {
    const ball = new Path2D(); ball.arc(0, DY, DR, 0, 7);
    P.layer((g) => {
      g.save(); g.clip(ball);
      const r = P2.rng(77), cols = ['#f4f6fa', '#c9cfdb', '#9aa3b5', '#ffffff', '#ffd1ea', '#cdeeff'], t = 0.34;
      for (let y = 0; y < 2 * DY; y += t) for (let x = -DR; x < DR; x += t) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x + 0.025, y + 0.025, t - 0.05, t - 0.05); }
      const sh = g.createRadialGradient(-0.7, DY + 0.7, 0.1, 0, DY, DR); sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(1, 'rgba(60,60,100,0.4)');
      g.fillStyle = sh; g.fillRect(-DR, 0, 2 * DR, 2 * DY); g.restore();
    }, '#000', { depth: 0.3, rim: 0.3 });
    P.layer(rectPath(-0.3, DY + DR - 0.1, 0.6, 0.45), C.chromeDark, { depth: 0.3 });
    const glints = new Path2D(); for (const [x, y, s] of [[-0.9, DY + 0.9, 0.42], [0.7, DY - 0.8, 0.3], [1.2, DY + 1.0, 0.25]]) { glints.moveTo(x, y - s); glints.quadraticCurveTo(x, y, x + s, y); glints.quadraticCurveTo(x, y, x, y + s); glints.quadraticCurveTo(x, y, x - s, y); glints.quadraticCurveTo(x, y, x, y - s); }
    P.layer(glints, '#ffffff', { depth: 0.2 }); neon(P, glints, '#ffffff');
  }, { x: 11.2, z: 3.2 });
  lit(disco);

  // a pink shopping bag and a big photo strip leaning at the front
  popup(P2.fromDrawing((g) => { P2.draw2.rect(g, -1.9, 0, 3.8, 4.2, 0.2); P2.draw2.poly(g, [[-1.0, 4.1], [-0.7, 4.1], [-0.7, 5.3], [0.7, 5.3], [0.7, 4.1], [1.0, 4.1], [1.0, 5.6], [-1.0, 5.6]]); }, { w: 4.2, h: 5.8 }), (P) => {
    P.gradient('#ffc9e4', '#ff8fc4', 0.3);
    P.layer(heartPath(0, 2.4, 0.9), '#ffffff', { depth: 0.4 });
    P.text('xo', 0, 2.3, { size: 0.6, font: ROUND, weight: 600, color: C.pink });
  }, { x: 15, z: -1 });

  popup(P2.shape.rect(3.2, 11.4), (P) => {
    P.fill(C.white);
    for (let i = 0; i < 4; i++) pair(P, -1.3, 8.4 - i * 2.65, 2.6, 2.4, C.photo[i]);
    P.text('Digibooth', 0, 0.45, { size: 0.45, font: ROUND, weight: 600, color: C.pink });
    stickers(P, -1.4, 1.4, 5, 31);
  }, { x: -19, z: 5.5, yaw: 0.18 });

  // a chrome star cut-out standing at the front right
  popup(starPts(0, 2.4, 2.4, 0.48, 0), (P) => { chrome(-2.4, 2.4, 5)(P); P.layer(starPath(0, 2.4, 1.6), C.pinkSoft, { depth: 0.5 }); glitter(P, -2, 0.5, 4, 4, 80); }, { x: 20, z: 6 });

  return {
    enter: [curtain, curtainBack],
    interactive: [booth, curtain, curtainBack, sign, ...tubes],
    layer: [booth, curtain, curtainBack, interior, sign, ...tubes],
  };
}
