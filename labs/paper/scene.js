// Digibooth paper test: the Minimal Editorial landing (docs/references/editorial.webp) rebuilt as a pop-up.
// harness.js is the papercraft kit's fixed harness (MIT, vendor/papercraft/LICENSE), kept as it is; this file is
// the world. Design rules: docs/STYLE.md section 4.
//
// PAPER SPEC
// BRIEF    The Editorial gallery room: sunlit white walls, tall windows on the left, a pale concrete floor with window
//          light, framed B&W photobooth strips, a rounded white booth with a linen curtain and an "Enter" placard,
//          a print slot with a burgundy light. Calm, sparse, monochrome, one accent. Refs: the mockup (layout, props)
//          and the owner's board (Bodoni italics, Fig. captions, contact sheets, prints pinned to walls).
// SUBJECT  The booth, slightly right of centre; the reader looks at the placard and the curtain first.
// STOCK    smooth white cardstock (fibre low), linen-printed curtain, kraft backs.
// PALETTE  ground light #e9e6df / dark #d8d3ca · walls #f4f2ed / shade #e3dfd7 · booth #f6f5f1 / inner #ece5d8 ·
//          linen #cdbfa9 · ink #161412 · frames #2a2622 · accent burgundy #7a2e35 · outside #c9d1d6 · shadow taupe #8a6f58
// LIGHT    key warm white #fff1dc from the left windows (az -60, el 48), frontal fill 0.3, taupe shadows.
// LENS     fov 26, pitch 42, a wide sharp band (the booth and the wall frames), soft blur at the top and bottom.
// GROUND   polished concrete: two greys in soft washes, fine aggregate, pale window-light patches.
// LAYOUT   back wall in three staggered panels (windows left, plain middle, gallery right), booth centre right,
//          bench + magazines + olive tree left in the window light, plinth with a vase + chair right, strips on the floor.
// MOTION   rise nearest first, staggered; the curtain swings aside on Enter.
// TYPES    flat cards (walls with cut windows, props), a prism fold (booth, plinth, bench), slotted crosses (tree),
//          layered prints for frames, placard, print slot.
// SOUND    none in the test.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold } from 'papercraft/lib/paperkit-3d.js';
import { createHarness } from './harness.js';
import { startBake, exportBake, bakeReport } from './bake.js';

const BAKE = await startBake();   // baked prints first: the build then only decodes images (bake.js)
const COARSE = matchMedia('(pointer: coarse)').matches;

await Promise.all([
  document.fonts.load('italic 500 40px "Bodoni Moda"'),
  document.fonts.load('400 40px "Archivo"'),
  document.fonts.load('40px "Pinyon Script"'),
]).catch(() => {});

const C = {
  ground: '#e6e2da', groundB: '#dcd7ce', groundC: '#e9e5de', sun: '#f8f5ee',
  wall: '#f4f2ed', wallShade: '#e3dfd7', booth: '#f6f5f1', boothShade: '#e6e3dc', inner: '#ece5d8',
  linen: '#ddd3c2', linenDark: '#cbbfab', ink: '#161412', frame: '#2a2622', mat: '#f7f6f2',
  accent: '#7a2e35', outside: '#c9d1d6', outsideB: '#b4bec5', oak: '#b49a7a', oakDark: '#8f765a',
  olive: '#7d8463', oliveDark: '#5d6448', pot: '#efece6', photo: ['#4a4743', '#6d6964', '#2f2d2a', '#8b8780'],
};
const SERIF = "'Bodoni Moda', Georgia, serif", SANS = "'Archivo', system-ui, sans-serif";
const { shade, mix } = P2;

const H = createHarness({
  ground: C.ground, stock: '#f6f5f2',
  bounds: { x0: -90, x1: 90, z0: -45, z1: 45 },
  // tall phone frames aim higher, so the booth sits mid-frame instead of over an empty floor
  view: { pitch: 37, dist: 68, fov: 26, target: innerHeight > innerWidth ? [2.5, 15, -8] : [2, 8, -6.5] },
  focus: [2, 5, -6], subject: [3, -6], autoOpen: false,
  light: { key: '#fff1dc', keyIntensity: 3.1, keyDir: [-0.85, 0.95, 0.3], fill: '#eef0f2', fillIntensity: 1.0, fillDir: [0.3, 0.55, 1.0],
           sky: '#f5f4f0', ground: '#bdb3a6', skyIntensity: 0.5, leak: '#8a6f58', shadowExtent: 45 },
  lens: { taps: COARSE ? 24 : 40, ao: COARSE ? 0.8 : 1.2, focusBand: 0.42, ramp: 0.34, maxBlur: 12, haze: '#e4e1da', hazeAmount: 0.18, aoTint: '#6b5644', shadowTint: '#3b3027',
          tint: [1.0, 1.0, 1.0], saturation: 0.92, exposure: 0.86, contrast: 1.12, greenDesat: 0.1, vignette: 0.02 },
});
const { popup } = H;
const rnd = P2.rng(11);

// ---- prints ---------------------------------------------------------------------------------------------------------
const plaster = (c) => (P) => { P.gradient(shade(c, 0.03), shade(c, -0.04), 0.35); P.felt(0.08); P.innerShade(shade(c, -0.45), { alpha: 0.14, blurPx: 14 }); };
const rectPath = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
// a framed photobooth strip (3 frames) laid as cut layers: frame, mat, photos, a person in each
const framedStrip = (P, cx, y0, s = 1, n = 3) => {
  const fw = 3.4 * s, fh = (1.4 + n * 1.55) * s;
  P.layer(rectPath(cx - fw / 2, y0, fw, fh), C.frame, { depth: 0.9 });
  P.layer(rectPath(cx - fw / 2 + 0.28 * s, y0 + 0.28 * s, fw - 0.56 * s, fh - 0.56 * s), C.mat, { depth: 0.4, shadow: 0.6 });
  const sw = 1.3 * s, sx = cx - sw / 2;
  P.layer(rectPath(sx, y0 + 0.62 * s, sw, n * 1.48 * s), '#fbfaf7', { depth: 0.3 });
  P.layer((g) => {
    for (let i = 0; i < n; i++) {
      const py = y0 + 0.72 * s + i * 1.48 * s;
      g.fillStyle = C.photo[(i + Math.floor(cx)) % 4]; g.fillRect(sx + 0.1 * s, py, sw - 0.2 * s, 1.3 * s);
    }
  }, '#000', { depth: 0.2, lip: 0.4 });
  P.layer((g) => {   // a simple bust in each frame: head + shoulders, cut from pale paper
    for (let i = 0; i < n; i++) {
      const py = y0 + 0.72 * s + i * 1.48 * s, bx = cx + (i % 2 ? 0.08 : -0.06) * s;
      g.beginPath(); g.ellipse(bx, py + 0.82 * s, 0.22 * s, 0.27 * s, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(bx, py + 0.05 * s, 0.5 * s, 0.42 * s, 0, 0, Math.PI); g.fill();
    }
  }, '#d9d4cc', { depth: 0.2, shadow: 0.5 });
};

// ---- the printed ground: polished concrete with window light -----------------------------------------------------
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn }) => {
  washes([C.ground, C.groundC, C.ground, mix(C.ground, C.groundB, 0.4)]);
  // window light: pale torn-paper patches thrown forward and to the right from the two windows
  for (const [x0, w] of [[-31, 6.5], [-21.5, 6.5]]) {
    const pts = [[x0, -13.2], [x0 + w, -13.2], [x0 + w + 9, -1.5], [x0 + 9.5, -1.5]];
    torn(pts, P2.rgba(C.sun, 0.95));
  }
  for (let k = 0; k < 5200; k++) {   // fine aggregate
    const x = -90 + r() * 180, z = -45 + r() * 90, rr = (0.04 + r() * 0.07) * ppu;
    g.fillStyle = r() < 0.6 ? 'rgba(120,110,98,0.22)' : 'rgba(255,253,248,0.55)';
    g.beginPath(); g.arc(X(x), Z(z), rr, 0, 7); g.fill();
  }
  // a few loose photo strips on the floor, printed into the page
  for (const [x, z, a] of [[-7, 7, 0.5], [-4.5, 8.5, -0.25], [11, 6.5, 0.9]]) {
    g.save(); g.translate(X(x), Z(z)); g.rotate(a);
    g.shadowColor = 'rgba(80,60,40,0.25)'; g.shadowBlur = 0.3 * ppu; g.shadowOffsetY = 0.1 * ppu;
    g.fillStyle = '#fbfaf7'; g.fillRect(-0.75 * ppu, -2.6 * ppu, 1.5 * ppu, 5.2 * ppu); g.shadowColor = 'transparent';
    for (let i = 0; i < 4; i++) { g.fillStyle = C.photo[(i + 1) % 4]; g.fillRect(-0.62 * ppu, (-2.45 + i * 1.25) * ppu, 1.24 * ppu, 1.05 * ppu); }
    g.restore();
  }
});

// ---- outside: a pale building seen through the windows ---------------------------------------------------------------
popup(P2.shape.rect(46, 34), (P) => {
  P.gradient(C.outside, shade(C.outside, -0.05), 0);
  P.layer((g) => { for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) g.fillRect(-21 + c * 4.8, 3 + r * 5, 2.4, 3.4); }, C.outsideB, { depth: 0.5, lip: 0.5 });
  P.felt(0.3);
}, { x: -27, z: -22, yaw: 0, effects: 0, res: 0.5 });

// ---- the back wall: three staggered panels -----------------------------------------------------------------------
const WALL_H = 48;
const win = (cx, w = 6.4, y0 = 2.2, h = 17) => [[cx - w / 2, y0], [cx + w / 2, y0], [cx + w / 2, y0 + h], [cx - w / 2, y0 + h]];
popup(P2.shape.rect(26, WALL_H), (P) => {
  plaster(C.wall)(P);
  // window reveals and mullions are cut layers round the openings
  P.layer((g) => { for (const cx of [-6.2, 3.3]) { g.fillRect(cx - 3.65, 1.7, 7.3, 0.5); } }, C.wallShade, { depth: 1.2 });   // sills
  P.text('01 — The gallery room', -12.2, 22.5, { size: 0.62, font: SANS, weight: 400, color: '#57544e', align: 'left' });
}, { x: -24, z: -14, yaw: 0, res: 0.75, holes: [win(-6.2), win(3.3)] });

// window mullions: thin cards standing just in front of the cut openings
for (const cx of [-30.2, -20.7]) {
  popup([[-0.17, 2.2], [0.17, 2.2], [0.17, 19.2], [-0.17, 19.2]], (P) => P.fill('#fbfaf7'), { x: cx, z: -13.85, yaw: 0, effects: 1 });
  popup([[-3.2, 12.2], [3.2, 12.2], [3.2, 12.55], [-3.2, 12.55]], (P) => P.fill('#fbfaf7'), { x: cx, z: -13.8, yaw: 0 });
}

popup(P2.shape.rect(22, WALL_H), (P) => {
  plaster(shade(C.wall, -0.015))(P);
  P.layer(rectPath(-11, 0, 22, 0.9), C.wallShade, { depth: 0.5 });   // skirting
}, { x: 0, z: -15.2, yaw: 0, effects: 0 });

for (const [x, z, w] of [[-55, -14.6, 36], [57, -14.8, 34]]) {
  popup(P2.shape.rect(w, WALL_H), (P) => { plaster(shade(C.wall, -0.01))(P); P.layer(rectPath(-w / 2, 0, w, 0.9), C.wallShade, { depth: 0.5 }); }, { x, z, yaw: 0, effects: 0, res: 0.4 });
}

const RIGHT_FRAMES = [[-7.5, 8.6], [-1.2, 8.2], [5.2, 8.6], [11.6, 8.2]];
popup(P2.shape.rect(30, WALL_H), (P) => {
  plaster(C.wall)(P);
  P.layer(rectPath(-15, 0, 30, 0.9), C.wallShade, { depth: 0.5 });
  RIGHT_FRAMES.forEach(([cx, y], i) => framedStrip(P, cx, y, 1.15, i === 3 ? 4 : 3));
  P.text('Fig. 002 — Contact prints, 2003', -9.3, 6.6, { size: 0.5, font: SERIF, italic: true, weight: 400, color: '#57544e', align: 'left' });
}, { x: 25, z: -14.2, yaw: 0, res: 0.75 });

// ---- the booth: a prism fold with a cut opening; interior, curtain and placard ------------------------------------
const BW = 11.4, BD = 7.6, BH = 17, bev = 1.0;
const BX = 2.5, BZ = -4.2;
const foot = [[-BW / 2 + bev, 0], [BW / 2 - bev, 0], [BW / 2, -bev], [BW / 2, -BD + bev], [BW / 2 - bev, -BD], [-BW / 2 + bev, -BD], [-BW / 2, -BD + bev], [-BW / 2, -bev]];
const FRONT = BW - 2 * bev;                 // the front wall's length (wall 0 runs x 0..FRONT)
const OPEN = { x0: 4.6, x1: 8.8, y0: 0.6, y1: 14.6 };
const boothFront = (P) => {
  P.gradient(shade(C.booth, 0.02), shade(C.booth, -0.04), 0.6); P.felt(0.06);
  // placard: a cut card on the face, "Enter" in Bodoni
  P.layer(rectPath(0.8, 7.2, 3.3, 4.0), '#fbfaf6', { depth: 1.0, rim: 0.4 });
  P.text('Enter', 2.45, 9.2, { size: 1.05, font: SERIF, weight: 500, color: C.ink });
  // print slot with its burgundy light, a strip peeking out
  P.layer(rectPath(1.35, 3.1, 2.0, 1.15), shade(C.booth, -0.06), { depth: 0.8 });
  P.layer(rectPath(1.55, 3.85, 1.6, 0.16), C.accent, { depth: 0.3 });
  P.layer(rectPath(1.65, 3.25, 1.4, 0.32), '#2c2a27', { depth: 0.3, lip: 0.2 });
  P.layer(rectPath(1.85, 2.2, 1.0, 1.25), '#fbfaf7', { depth: 0.5 });
  P.layer((g) => { for (let i = 0; i < 2; i++) g.fillRect(1.95, 2.35 + i * 0.55, 0.8, 0.45); }, '#5d5a55', { depth: 0.15, lip: 0.2 });
  // panel seams
  P.layer(rectPath(0, 15.6, FRONT, 0.12), shade(C.booth, -0.1), { depth: 0.2, lip: 0 });
  P.innerShade(shade(C.booth, -0.5), { alpha: 0.12, blurPx: 12 });
};
const boothSide = (P) => { P.gradient(shade(C.booth, 0.0), shade(C.booth, -0.07), 0.9); P.felt(0.06); P.layer(rectPath(0, 15.6, 9, 0.12), shade(C.booth, -0.1), { depth: 0.2, lip: 0 }); };
const boothNode = prismFold(foot, {
  paper: H.paper, h: BH, roof: 'flat',
  paints: { wall: [boothFront, boothSide, boothSide, boothSide, boothSide, boothSide, boothSide, boothSide], roof: plaster(C.booth) },
  holes: { 0: [[[OPEN.x0, OPEN.y0], [OPEN.x1, OPEN.y0], [OPEN.x1, OPEN.y1], [OPEN.x0, OPEN.y1]]] },
  print: H.cardOpts(BX, BZ),
});
const booth = popup(null, null, { node: boothNode, x: BX, z: BZ, height: BH });
const openX = BX - FRONT / 2 + (OPEN.x0 + OPEN.x1) / 2;   // world x of the opening's centre

// the interior: a cream back panel with the screen, lens and a soft light strip (seen through the opening)
popup(P2.shape.rect(5.6, 14.4), (P) => {
  P.gradient(shade(C.inner, 0.04), shade(C.inner, -0.08), 0);
  P.layer(rectPath(-1.4, 6.4, 2.8, 2.1), '#33312e', { depth: 0.6 });         // screen
  P.layer(rectPath(-1.2, 6.6, 2.4, 1.7), '#4d4a46', { depth: 0.2, lip: 0.3 });
  P.layer((g) => { g.beginPath(); g.arc(0, 9.4, 0.32, 0, 7); g.fill(); }, '#1d1c1a', { depth: 0.4 });   // lens
  P.layer(rectPath(1.75, 3.4, 0.45, 7.4), '#fffaf0', { depth: 0.3 });       // light strip
  P.glow((g) => { g.fillStyle = '#ffffff'; g.fillRect(1.75, 3.4, 0.45, 7.4); });
  P.layer(rectPath(-2.6, 3.0, 5.2, 0.9), shade(C.inner, -0.1), { depth: 0.6 });   // seat ledge
}, { x: openX - 0.4, z: BZ - BD + 1.2, yaw: 0, order: booth.order + 0.5 });

// the curtain: two linen cards hung behind the opening, pleats printed as stripes; it folds away on Enter
const curtainPts = (w, h) => [[-w / 2, 0.25], [w / 2, 0.15], [w / 2, h], [-w / 2, h]];
const linen = (dark) => (P) => {
  P.gradient(shade(dark ? C.linenDark : C.linen, 0.06), shade(dark ? C.linenDark : C.linen, -0.08), 0);
  P.layer((g) => { for (let k = -3; k <= 3; k++) g.fillRect(k * 0.62 - 0.13, 0, 0.26, 14); }, shade(C.linen, -0.14), { depth: 0.35, lip: 0.5, shadow: 0.6 });
  P.felt(0.25);
};
const curtainBack = popup(curtainPts(2.6, 13.8), linen(true), { x: openX + 1.1, z: BZ - 0.9, yaw: 0, order: booth.order + 0.7 });
const curtain = popup(curtainPts(2.4, 13.9), linen(false), { x: openX + 0.75, z: BZ - 0.55, yaw: 0, order: booth.order + 0.6 });

// ---- props -----------------------------------------------------------------------------------------------------------
// gallery bench in the window light (oak prism fold) with a magazine on it
const benchNode = prismFold([[-4.2, 0], [4.2, 0], [4.2, -2.2], [-4.2, -2.2]], { paper: H.paper, h: 2.1, roof: 'flat',
  paints: { wall: (P) => { P.gradient(C.oak, C.oakDark, 0); P.marks('stripe', { color: shade(C.oakDark, -0.2), alpha: 0.18, size: 0.08 }); P.felt(0.4); }, roof: (P) => { P.gradient(shade(C.oak, 0.08), C.oak, 0.3); P.felt(0.4); } },
  print: H.cardOpts(-11, 0.5) });
const bench = popup(null, null, { node: benchNode, x: -11, z: 0.5, height: 2.1 });
popup(P2.shape.rect(2.6, 3.4), (P) => {   // an open magazine standing on the bench: Issue 01
  P.fill('#fbfaf7');
  P.layer(rectPath(-1.1, 0.35, 2.2, 2.2), '#3b3936', { depth: 0.4 });
  P.layer((g) => { g.beginPath(); g.ellipse(0, 1.7, 0.42, 0.52, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0.35, 0.95, 0.75, 0, 0, Math.PI); g.fill(); }, '#d6d1c9', { depth: 0.3 });
  P.text('Issue 01', 0, 2.95, { size: 0.36, font: SERIF, italic: true, weight: 500, color: C.ink });
}, { parent: benchNode.userData.top, x: 1.6, z: 0.2, order: bench.order + 0.5 });

// olive tree in a white pot by the window (slotted cross)
const olive = P2.fromDrawing((g) => {
  P2.draw2.rect(g, -1.2, 0, 2.4, 2.4); P2.draw2.rect(g, -0.13, 2.2, 0.26, 3.4);
  P2.draw2.ell(g, -0.7, 6.4, 1.9, 1.6); P2.draw2.ell(g, 0.9, 7.4, 1.8, 1.5); P2.draw2.ell(g, -0.1, 8.6, 1.7, 1.4); P2.draw2.ell(g, 1.1, 5.6, 1.3, 1.1);
}, { w: 6.4, h: 10.4 });
popup(olive, (P) => {
  P.fill(C.olive);
  P.layer((g) => { g.fillRect(-0.13, 2.2, 0.26, 3.8); }, '#6a5a48', { depth: 0.4 });
  P.layer((g) => { for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()); P2.fillLeaf(g, Math.cos(a) * 2.3 * r + 0.2, 7.1 + Math.sin(a) * 1.9 * r, 0.75, rnd() * 6.28, 0.28); } }, C.oliveDark, { depth: 0.5 });
  P.layer((g) => { for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()); P2.fillLeaf(g, Math.cos(a) * 2.1 * r + 0.2, 7.2 + Math.sin(a) * 1.8 * r, 0.7, rnd() * 6.28, 0.28); } }, '#a3a98a', { depth: 0.5 });
  P.layer(rectPath(-1.2, 0, 2.4, 2.4), C.pot, { depth: 0.8, rim: 0.4 });
  P.layer(rectPath(-1.3, 2.05, 2.6, 0.35), shade(C.pot, -0.05), { depth: 0.5 });
}, { x: -19, z: -9, cross: true, scale: 1.45 });

// a plinth with a black vase (gallery object) and a folding chair, right of the booth
const plinthNode = prismFold([[-1.7, 0], [1.7, 0], [1.7, -3.4], [-1.7, -3.4]], { paper: H.paper, h: 6, roof: 'flat',
  paints: { wall: plaster('#f7f6f3'), roof: plaster('#fbfaf8') }, print: H.cardOpts(13.5, -5) });
const plinth = popup(null, null, { node: plinthNode, x: 13.5, z: -5, height: 6 });
const vase = P2.fromDrawing((g) => { P2.draw2.ell(g, 0, 1.3, 1.0, 1.3); P2.draw2.rect(g, -0.32, 2.2, 0.64, 1.3); P2.draw2.rect(g, -0.6, 0, 1.2, 0.4); }, { w: 2.2, h: 3.6 });
popup(vase, (P) => { P.gradient('#3a3835', '#1d1c1a', 0.8); P.layer((g) => { g.beginPath(); g.ellipse(-0.4, 1.5, 0.16, 0.6, 0.2, 0, 7); g.fill(); }, 'rgba(255,255,255,0.25)', { depth: 0.1, shadow: 0 }); },
  { parent: plinthNode.userData.top, x: 0, z: 0, order: plinth.order + 0.5 });

// two unframed prints leaning against the gallery wall, waiting to be hung
for (const [x, z, w, h, tone] of [[24, -11.6, 4.6, 6.0, '#56534f'], [28.5, -11.2, 3.8, 5.0, '#8b8781']]) {
  popup(P2.shape.rect(w, h), (P) => {
    P.fill('#fbfaf7');
    P.layer(rectPath(-w / 2 + 0.5, 0.5, w - 1, h - 1.4), tone, { depth: 0.3 });
    P.layer((g) => { g.beginPath(); g.ellipse(0, h * 0.62, w * 0.12, w * 0.15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0.5, w * 0.3, h * 0.26, 0, 0, Math.PI); g.fill(); }, '#d4cfc7', { depth: 0.25 });
  }, { x, z, yaw: -0.08 });
}

// a stack of magazines on the floor (layered card)
popup([[-2.2, 0], [2.2, 0], [2.2, 1.6], [-2.2, 1.6]], (P) => {
  P.fill('#f3f1ec');
  P.layer((g) => { const cs = ['#2b2927', '#e9e5de', '#7a2e35', '#cfcac2', '#fbfaf7']; cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(-2.1 + (i % 2) * 0.15, i * 0.31, 4.1, 0.27); g.fill(); }); }, '#000', { depth: 0.4 });
}, { x: -3.5, z: 3.5 });

// a framed print on an easel at the front left, blurred by the lens: Fig. 001
popup(P2.fromDrawing((g) => { const D = P2.draw2; D.rect(g, -2.6, 3.2, 5.2, 6.6); D.rect(g, -2.2, 0, 0.3, 4); D.rect(g, 1.9, 0, 0.3, 4); }, { w: 5.6, h: 10 }), (P) => {
  P.fill(C.oakDark);
  P.layer(rectPath(-2.6, 3.2, 5.2, 6.6), C.frame, { depth: 0.8 });
  P.layer(rectPath(-2.3, 3.5, 4.6, 6.0), C.mat, { depth: 0.4 });
  P.layer(rectPath(-1.7, 4.6, 3.4, 4.3), '#5c5955', { depth: 0.3 });
  P.layer((g) => { g.beginPath(); g.ellipse(0, 7.3, 0.6, 0.75, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 4.6, 1.4, 1.3, 0, 0, Math.PI); g.fill(); }, '#d4cfc7', { depth: 0.3 });
  P.text('Fig. 001', -1.7, 4.0, { size: 0.32, font: SERIF, italic: true, weight: 400, color: '#57544e', align: 'left' });
}, { x: -19, z: 5.5 });

H.start();
H.setOpen(true);
H.onRestart(() => H.setOpen(true));
window.__paperBake = { export: exportBake, report: bakeReport };
document.documentElement.dataset.prints = BAKE;
// the poster (a baked picture of the flat page) fades out once the live page is drawing
requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('poster')?.classList.add('gone')));

// ---- free camera: drag (or arrow keys) to swing round the booth and to look from lower or higher ------------------
// The harness eases view.yaw / view.pitch toward view.tyaw / view.tpitch; these limits replace its narrow ones.
const ORBIT = { yaw: [-38, 38], pitch: [22, 56] };
const V = H.view, clampV = () => {
  V.tyaw = Math.min(ORBIT.yaw[1], Math.max(ORBIT.yaw[0], V.tyaw));
  V.tpitch = Math.min(ORBIT.pitch[1], Math.max(ORBIT.pitch[0], V.tpitch));
};
let orbit = null; const yaw0 = V.tyaw, pitch0 = V.tpitch;
window.__paperView = V;   // for review captures
H.renderer.domElement.addEventListener('pointerdown', (e) => { orbit = { x: e.clientX, y: e.clientY, yaw: V.tyaw, pitch: V.tpitch }; H.renderer.domElement.style.cursor = 'grabbing'; });
addEventListener('pointermove', (e) => {
  if (!orbit) return;
  const k = 110 / Math.min(innerWidth, innerHeight);          // one screen-short-side drag ~ 110 degrees
  V.tyaw = orbit.yaw - (e.clientX - orbit.x) * k;
  V.tpitch = orbit.pitch + (e.clientY - orbit.y) * k * 0.6;
  clampV();
});
addEventListener('pointerup', () => { orbit = null; H.renderer.domElement.style.cursor = ''; });
addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key];
  if (!d) return; e.preventDefault(); V.tyaw += d[0]; V.tpitch += d[1]; clampV();
});
H.renderer.domElement.addEventListener('dblclick', () => { V.tyaw = yaw0; V.tpitch = pitch0; });

// ---- HTML tags pinned to 3D points (the app's printed-card tags, real text) ----------------------------------------
const THREE = H.THREE;
const tags = [
  { label: 'Enter the booth', at: [BX - FRONT / 2 + 2.45, 13.4, BZ + 0.2], go: 'enter' },
  { label: 'Gallery Mono', sub: 'Filter', dot: true, at: [-19, 11.5, 5.5], go: '../../#/camera' },
  { label: 'Matte Portrait', sub: 'Filter', dot: true, at: [23.8, 18.8, -14], go: '../../#/camera' },
].map((t) => {
  const el = document.createElement('button'); el.className = 'tag';
  el.innerHTML = `<span>${t.dot ? '<i></i>' : ''}${t.label}${t.sub ? `<small>${t.sub}</small>` : ''}</span>`;
  document.body.append(el); return { ...t, el, v: new THREE.Vector3(...t.at) };
});
let entering = false;
for (const t of tags) t.el.addEventListener('click', (e) => {
  e.stopPropagation();
  if (t.go !== 'enter') { location.href = t.go; return; }
  if (entering) return; entering = true;
  // the curtain folds away, then the camera screen opens
  H.fold(curtain, false, 0); H.fold(curtainBack, false, 0.08);
  setTimeout(() => { location.href = '../../#/camera'; }, 1100);
});
for (const t of tags) t.el.addEventListener('pointerdown', (e) => e.stopPropagation());
const canvas = H.renderer.domElement, p = new THREE.Vector3();
document.getElementById('loading')?.remove();
const t0 = performance.now();
(function place() {
  const r = canvas.getBoundingClientRect();
  for (const t of tags) {
    p.copy(t.v).project(H.camera);
    const bw = t.el.offsetWidth, bh = t.el.offsetHeight;
    const x = Math.min(innerWidth - bw / 2 - 12, Math.max(bw / 2 + 12, r.left + (p.x + 1) / 2 * r.width));
    const y = Math.min(innerHeight - 12, Math.max(bh + 64, r.top + (1 - p.y) / 2 * r.height));
    t.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    if (performance.now() - t0 > 1400) t.el.classList.add('on');
  }
  requestAnimationFrame(place);
})();
