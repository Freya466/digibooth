// The gallery board: strips and collage pages arranged on a surface (a gallery wall, a scrapbook page, a corkboard).
// The look follows theme.json gallery.style, like the gallery's CSS (engine looks, keyed by style, never by theme):
//   wall       plaster wall with a picture rail; prints in a white mat and a thin black frame
//   scrapbook  pastel dotted paper; white-bordered prints held by washi tape
//   corkboard  cork; prints held by a push pin
//   album      a cream album page with a lace hem and a ribbon; prints held by photo corners
// theme.json gallery.board may give { texture: 'path.webp' } to paint the surface with a picture instead, and the
// theme's colours tint the fixings (accent: pins, tape).
//
// Board coordinates: the board is UNIT wide; a piece is { x, y (centre), w (width), rot (radians) } in those units,
// so a board looks the same on every screen. Its height grows with what is on it.

export const UNIT = 1000;
const MIN_H = 1300;

const rng = (seed) => { let s = seed || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const hash = (str) => { let n = 7; for (const c of str) n = (n * 31 + c.charCodeAt(0)) | 0; return Math.abs(n) || 1; };

/** Default width of a new piece, in board units. aspect = width / height. */
export const defaultWidth = (aspect) => (aspect < 0.45 ? 150 : 220);

/** The board's height for its pieces. */
export function boardHeight(pieces, sizeOf) {
  let bottom = 0;
  for (const p of pieces) {
    const { h } = sizeOf(p);
    bottom = Math.max(bottom, p.y + Math.max(p.w, h) / 2);
  }
  return Math.max(MIN_H, Math.ceil((bottom + 260) / 100) * 100);
}

/** A free spot for a new piece of width w and height h (scanning rows from the top). */
export function freeSpot(pieces, sizeOf, w, h) {
  const boxes = pieces.map((p) => { const s = sizeOf(p); return { x0: p.x - s.w / 2, x1: p.x + s.w / 2, y0: p.y - s.h / 2, y1: p.y + s.h / 2 }; });
  const gap = 30;
  for (let y = 90 + h / 2; y < 20000; y += 60) {
    for (let x = gap + w / 2; x <= UNIT - gap - w / 2; x += 40) {
      const b = { x0: x - w / 2 - gap, x1: x + w / 2 + gap, y0: y - h / 2 - gap, y1: y + h / 2 + gap };
      if (!boxes.some((o) => o.x0 < b.x1 && o.x1 > b.x0 && o.y0 < b.y1 && o.y1 > b.y0)) return { x, y };
    }
  }
  return { x: UNIT / 2, y: 200 };
}

// ---- surfaces ----------------------------------------------------------------------------------------------------

const surfaces = {
  wall(g, W, H) {
    g.fillStyle = '#e7e5df'; g.fillRect(0, 0, W, H);
    const r = rng(11);
    // plaster: soft cloudy patches at two scales (a little noise, blown up smoothly), like hand-trowelled lime
    for (const [cell, alpha] of [[70, 0.3], [22, 0.16]]) {
      const n = document.createElement('canvas');
      n.width = Math.ceil(W / cell) + 1; n.height = Math.ceil(H / cell) + 1;
      const ng = n.getContext('2d');
      for (let y = 0; y < n.height; y++) {
        for (let x = 0; x < n.width; x++) {
          const v = r();
          ng.fillStyle = v < 0.5 ? `rgba(120,112,98,${(0.5 - v) * 0.9})` : `rgba(255,253,246,${(v - 0.5) * 1.2})`;
          ng.fillRect(x, y, 1, 1);
        }
      }
      g.save(); g.globalAlpha = alpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(n, 0, 0, n.width * cell, n.height * cell);
      g.restore();
    }
    g.lineCap = 'round';
    for (let i = 0; i < (W * H) / 34000; i++) {   // faint trowel sweeps
      const x = r() * W, y = r() * H, len = 60 + r() * 160, a = (r() - 0.5) * 0.8;
      g.strokeStyle = r() < 0.55 ? 'rgba(255,255,255,0.09)' : 'rgba(90,82,70,0.025)';
      g.lineWidth = 18 + r() * 34;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 + (r() - 0.5) * 30, x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
    }
    for (let i = 0; i < (W * H) / 2600; i++) {   // paper fibres in the finish
      const x = r() * W, y = r() * H, len = 3 + r() * 9, a = r() * Math.PI;
      g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(80,72,60,0.12)';
      g.lineWidth = 0.5 + r() * 0.6;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * len * 0.5, y + Math.sin(a + 0.6) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
    for (let i = 0; i < (W * H) / 700; i++) {   // fine grain and pores
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.045)';
      g.fillRect(r() * W, r() * H, 0.8 + r() * 2.2, 0.8 + r() * 2.2);
    }
    const light = g.createLinearGradient(0, 0, W, H);   // a soft daylight wash
    light.addColorStop(0, 'rgba(255,250,240,0.35)'); light.addColorStop(0.6, 'rgba(255,255,255,0)'); light.addColorStop(1, 'rgba(0,0,0,0.05)');
    g.fillStyle = light; g.fillRect(0, 0, W, H);
    g.fillStyle = '#cfccc4'; g.fillRect(0, 34, W, 10);   // picture rail
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 34, W, 2);
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, 44, W, 4);
  },
  scrapbook(g, W, H, colors) {
    g.fillStyle = mix(colors.bg ?? '#cfe3ff', '#ffffff', 0.35); g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(120,110,200,0.16)';
    for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) { g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill(); }
    const r = rng(5), cols = ['#ffffff', colors.accent ?? '#ff4fa3', '#b9ebff', '#fff3a8'];
    for (let i = 0; i < (W * H) / 5000; i++) {   // glitter
      g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.5 + r() * 0.5;
      const x = r() * W, y = r() * H, s = 1 + r() * 2.2;
      g.fillRect(x - s / 2, y - s / 2, s, s);
    }
    g.globalAlpha = 1;
  },
  corkboard(g, W, H) {
    g.fillStyle = '#b98a58'; g.fillRect(0, 0, W, H);
    const r = rng(17);
    const cols = ['rgba(92,58,30,0.55)', 'rgba(222,180,128,0.55)', 'rgba(140,96,56,0.5)', 'rgba(60,36,18,0.4)'];
    for (let i = 0; i < (W * H) / 60; i++) {
      g.fillStyle = cols[i % cols.length];
      const s = 0.8 + r() * 2.6;
      g.beginPath(); g.ellipse(r() * W, r() * H, s, s * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2); g.fill();
    }
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,5,0.25)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.lineWidth = 22; g.strokeStyle = '#7a4f2c'; g.strokeRect(11, 0, W - 22, H + 30);   // a wooden edge
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,220,170,0.35)'; g.strokeRect(22, 11, W - 44, H + 30);
  },
  album(g, W, H, colors) {
    g.fillStyle = mix(colors.bg ?? '#f4ecdc', '#ffffff', 0.25); g.fillRect(0, 0, W, H);
    const r = rng(29);
    for (let i = 0; i < (W * H) / 900; i++) {   // paper fibres
      g.fillStyle = r() < 0.5 ? 'rgba(120,95,70,0.07)' : 'rgba(255,255,255,0.3)';
      g.fillRect(r() * W, r() * H, 2 + r() * 7, 1);
    }
    const v = g.createLinearGradient(0, 0, W, 0);   // the page curves into the spine on the left
    v.addColorStop(0, 'rgba(80,55,35,0.22)'); v.addColorStop(0.06, 'rgba(80,55,35,0)'); v.addColorStop(0.97, 'rgba(80,55,35,0)'); v.addColorStop(1, 'rgba(80,55,35,0.12)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    // a lace hem along the top and a ribbon bookmark hanging from it
    const s = 34;
    g.fillStyle = '#fffaf0'; g.shadowColor = 'rgba(80,55,35,0.15)'; g.shadowBlur = 4; g.shadowOffsetY = 2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 22);
    for (let x = W; x > 0; x -= s) g.arc(x - s / 2, 22, s / 2, 0, Math.PI, false);
    g.closePath(); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = 'rgba(170,150,120,0.4)';
    for (let x = s / 2; x < W; x += s) { g.beginPath(); g.arc(x, 26, 3.2, 0, Math.PI * 2); g.fill(); }
    const rx = W - 90, rh = Math.min(H * 0.35, 520);
    g.fillStyle = colors.accent ?? '#7a2233';
    g.beginPath(); g.moveTo(rx, 0); g.lineTo(rx + 34, 0); g.lineTo(rx + 34, rh); g.lineTo(rx + 17, rh - 22); g.lineTo(rx, rh); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(rx + 6, 0, 6, rh - 12);
  },
  grid(g, W, H, colors) { g.fillStyle = colors.bg ?? '#f4f2ee'; g.fillRect(0, 0, W, H); },
};

// ---- how a piece sits on the surface -------------------------------------------------------------------------------

const looks = {
  wall: {
    pad: (w) => w * 0.07,   // white mat
    under(g, w, h, pad) {
      g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 22; g.shadowOffsetY = 12;
      g.fillStyle = '#1c1c1c'; g.fillRect(-w / 2 - pad - 4, -h / 2 - pad - 4, w + pad * 2 + 8, h + pad * 2 + 8);
      g.shadowColor = 'transparent';
      g.fillStyle = '#ffffff'; g.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
    },
    over(g, w, h) {
      // the glass: a faint diagonal reflection
      const glare = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      glare.addColorStop(0, 'rgba(255,255,255,0)'); glare.addColorStop(0.45, 'rgba(255,255,255,0.10)'); glare.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.fillStyle = glare; g.fillRect(-w / 2, -h / 2, w, h);
    },
  },
  scrapbook: {
    pad: (w) => w * 0.05,   // white border
    under(g, w, h, pad) {
      g.shadowColor = 'rgba(60,40,120,0.25)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
      g.fillStyle = '#ffffff'; g.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2 + pad * 0.8);
      g.shadowColor = 'transparent';
    },
    over(g, w, h, pad, colors, seed) {
      const r = rng(seed), tapes = [colors.accent ?? '#ff4fa3', '#8fd3ff', '#c9a8ff', '#fff07a'];
      const tape = (x, y, len, rot, col) => {
        g.save(); g.translate(x, y); g.rotate(rot);
        g.globalAlpha = 0.72; g.fillStyle = col;
        g.beginPath();
        const th = Math.max(14, len * 0.28);
        g.moveTo(-len / 2, -th / 2);
        for (let k = 0; k <= 6; k++) g.lineTo(-len / 2 + (len * k) / 6, -th / 2 + (k % 2 ? 2 : -1));
        g.lineTo(len / 2, th / 2);
        for (let k = 6; k >= 0; k--) g.lineTo(-len / 2 + (len * k) / 6, th / 2 + (k % 2 ? 1 : -2));
        g.closePath(); g.fill();
        g.globalAlpha = 0.25; g.fillStyle = '#ffffff'; g.fillRect(-len / 2, -th / 2, len, th * 0.3);
        g.restore();
      };
      const len = Math.min(90, Math.max(46, w * 0.42));
      tape(0, -h / 2 - pad + 2, len, (r() - 0.5) * 0.3, tapes[Math.floor(r() * tapes.length)]);
      if (r() < 0.5) tape(w / 2 + pad - 8, h / 2 + pad - 4, len * 0.7, -0.7 + r() * 0.2, tapes[Math.floor(r() * tapes.length)]);
    },
  },
  corkboard: {
    pad: (w) => w * 0.035,
    under(g, w, h, pad) {
      g.shadowColor = 'rgba(30,15,5,0.45)'; g.shadowBlur = 14; g.shadowOffsetX = 4; g.shadowOffsetY = 8;
      g.fillStyle = '#fbf8f1'; g.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
      g.shadowColor = 'transparent';
    },
    over(g, w, h, pad, colors) {
      const y = -h / 2 - pad + Math.max(10, w * 0.06), R = Math.max(7, Math.min(13, w * 0.055));
      g.fillStyle = 'rgba(30,15,5,0.35)'; g.beginPath(); g.ellipse(4, y + 6, R, R * 0.7, 0, 0, Math.PI * 2); g.fill();
      const pin = g.createRadialGradient(-R * 0.35, y - R * 0.35, R * 0.1, 0, y, R);
      pin.addColorStop(0, '#ff8a8a'); pin.addColorStop(0.35, colors.accent ?? '#b3261e'); pin.addColorStop(1, '#3a0a0e');
      g.fillStyle = pin; g.beginPath(); g.arc(0, y, R, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(-R * 0.35, y - R * 0.35, R * 0.22, 0, Math.PI * 2); g.fill();
    },
  },
  album: {
    pad: (w) => w * 0.045,   // a cream border
    under(g, w, h, pad) {
      g.shadowColor = 'rgba(80,55,35,0.28)'; g.shadowBlur = 12; g.shadowOffsetY = 5;
      g.fillStyle = '#fffdf7'; g.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
      g.shadowColor = 'transparent';
    },
    over(g, w, h, pad, colors) {
      const c = Math.max(18, Math.min(46, Math.min(w, h) * 0.16));   // four kraft photo corners
      const x0 = -w / 2 - pad, y0 = -h / 2 - pad, x1 = w / 2 + pad, y1 = h / 2 + pad, o = c * 0.18;
      g.shadowColor = 'rgba(60,40,20,0.3)'; g.shadowBlur = 3; g.shadowOffsetY = 1;
      g.fillStyle = colors.accent ? mix(colors.accent, '#c49a6c', 0.55) : '#a4704a';
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        g.beginPath(); g.moveTo(x - sx * o, y - sy * o); g.lineTo(x + sx * c, y - sy * o); g.lineTo(x - sx * o, y + sy * c); g.closePath(); g.fill();
      }
      g.shadowColor = 'transparent';
    },
  },
  grid: {
    pad: () => 0,
    under(g, w, h) { g.shadowColor = 'rgba(0,0,0,0.2)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#fff'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; },
    over() {},
  },
};

function mix(a, b, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}

/** How much room the fixings take around a piece (for hit testing and the selection box). */
export const padOf = (style, w) => (looks[style] ?? looks.grid).pad(w);

/** Paints the board's surface (W × H board units). texture: an optional picture, painted with paintTexture. */
export function paintSurface(g, { style, colors, W = UNIT, H, texture = null, paintTexture = null }) {
  g.save();
  if (texture && paintTexture) paintTexture(g, texture, 0, 0, W, H);
  else (surfaces[style] ?? surfaces.grid)(g, W, H, colors);
  g.restore();
}

/**
 * Draws pieces ([{ key, x, y, w, rot, aspect, image }]) in order, each sitting on the surface the style's way.
 * A decoration sticker ({ ..., sticker: def }) is drawn as it is, by paintSticker(g, def, { cx, cy, w, rot }).
 */
export function paintPieces(g, { style, colors, pieces, paintSticker = null }) {
  const look = looks[style] ?? looks.grid;
  for (const p of pieces) {
    if (p.sticker) { paintSticker?.(g, p.sticker, { cx: p.x, cy: p.y, w: p.w, rot: p.rot ?? 0 }); continue; }
    const w = p.w, h = p.w / p.aspect, pad = look.pad(w);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot ?? 0);
    look.under(g, w, h, pad, colors);
    if (p.image) g.drawImage(p.image, -w / 2, -h / 2, w, h);
    else { g.fillStyle = '#e9e6e1'; g.fillRect(-w / 2, -h / 2, w, h); }
    look.over(g, w, h, pad, colors, hash(p.key));
    g.restore();
  }
}
