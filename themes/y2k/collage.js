// Y2K Digicam collage kit: glitter, disco tiles and a dreamy sky; silver and pink digicams, a flip phone, an mp3
// player and an OS photo window to hold your strips. Everything is invented (no real brands). See js/collage/render.js.

import { rng, speckle, sparkle, shadow, clearShadow, vgrad, lgrad, rr } from '../../js/collage/paint.js';
import { imageBackgrounds, imageHolders, imageStickers } from './collage/pieces.js';

const ROUND = "'Fredoka', 'Trebuchet MS', sans-serif";
const LCD = "'VT323', ui-monospace, monospace";
export const fonts = ['600 40px "Fredoka"', '400 40px "VT323"'];

// ---- backgrounds ------------------------------------------------------------------------------------------------
const drawnBackgrounds = [
  {
    id: 'glitter', name: 'Lilac glitter',
    draw(g, W, H) {
      g.fillStyle = vgrad(g, 0, H, [[0, '#e9d7ff'], [0.5, '#d4bdf6'], [1, '#f4c8ec']]);
      g.fillRect(0, 0, W, H);
      speckle(g, W, H, Math.round((W * H) / 260), ['rgba(255,255,255,0.85)', 'rgba(255,214,240,0.9)', 'rgba(184,160,236,0.9)', 'rgba(255,255,255,0.5)'], [0.8, 2.4], 3);
      const r = rng(9);
      for (let i = 0; i < 46; i++) sparkle(g, r() * W, r() * H, 6 + r() * 16, r() < 0.5 ? '#ffffff' : '#ffe1f3');
    },
  },
  {
    id: 'disco', name: 'Disco tiles',
    draw(g, W, H) {
      g.fillStyle = '#5b4f7d'; g.fillRect(0, 0, W, H);
      const T = W / 14, r = rng(4);
      for (let y = 0; y < H + T; y += T) {
        for (let x = 0; x < W + T; x += T) {
          const l = 62 + r() * 32, hue = 250 + r() * 70;
          g.fillStyle = `hsl(${hue} ${18 + r() * 30}% ${l}%)`;
          g.fillRect(x + 1.5, y + 1.5, T - 3, T - 3);
          if (r() < 0.22) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x + 4, y + 4, T * 0.35, T * 0.12); }
        }
      }
      const glow = g.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, W * 0.9);
      glow.addColorStop(0, 'rgba(255,190,240,0.45)'); glow.addColorStop(1, 'rgba(255,190,240,0)');
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 18; i++) sparkle(g, r() * W, r() * H, 8 + r() * 18, '#ffffff');
    },
  },
  {
    id: 'sky', name: 'Dreamy sky',
    draw(g, W, H) {
      g.fillStyle = vgrad(g, 0, H, [[0, '#7fb3ff'], [0.55, '#b9d6ff'], [1, '#ffd9f1']]);
      g.fillRect(0, 0, W, H);
      const r = rng(12);
      for (let i = 0; i < 9; i++) {
        const cx = r() * W, cy = r() * H, s = W * (0.12 + r() * 0.12);
        g.fillStyle = 'rgba(255,255,255,0.92)';
        g.beginPath();
        for (const [dx, dy, k] of [[0, 0, 1], [0.9, 0.15, 0.75], [-0.9, 0.2, 0.7], [0.45, -0.35, 0.8], [-0.4, -0.3, 0.7]]) g.arc(cx + dx * s, cy + dy * s, s * 0.55 * k, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 22; i++) sparkle(g, r() * W, r() * H, 5 + r() * 12, 'rgba(255,255,255,0.9)');
    },
  },
  {
    id: 'checker', name: 'Pastel checks',
    draw(g, W, H) {
      const T = W / 9;
      for (let y = 0, j = 0; y < H; y += T, j++) for (let x = 0, i = 0; x < W; x += T, i++) {
        g.fillStyle = (i + j) % 2 ? '#c6a6e8' : '#f3c4ec'; g.fillRect(x, y, T + 1, T + 1);
      }
      speckle(g, W, H, Math.round((W * H) / 900), ['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.4)'], [0.8, 2], 7);
    },
  },
];

// ---- holders (box: 100 units tall, 100 × aspect wide) --------------------------------------------------------------
function digicam(id, name, body, edge, accent) {
  return {
    id, name, aspect: 1.42, accepts: 'photo', window: { x: 10, y: 15, w: 88, h: 66, r: 2.5 },
    under(g) {
      shadow(g, 8, 3, 0.3);
      rr(g, 1, 3, 140, 94, 12, lgrad(g, 0, 0, 0, 100, [[0, body[0]], [0.5, body[1]], [1, body[2]]]));
      clearShadow(g);
      g.lineWidth = 1.2; g.strokeStyle = edge; g.stroke();
      rr(g, 6, 10, 96, 76, 6, '#20232e');                    // screen bezel
      g.fillStyle = 'rgba(40,44,60,0.45)'; g.font = `600 5px ${ROUND}`; g.fillText('DIGI-CAM  3.2 MEGA PIXELS', 8, 93.5);
      // buttons
      g.fillStyle = lgrad(g, 106, 20, 136, 50, [[0, '#fff'], [1, edge]]);
      g.beginPath(); g.arc(121, 38, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = body[1]; g.beginPath(); g.arc(121, 38, 5.5, 0, Math.PI * 2); g.fill();
      for (const [x, y, c] of [[110, 64, accent], [122, 64, '#fff'], [134, 64, '#fff']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 3.6, 0, Math.PI * 2); g.fill(); }
      rr(g, 108, 74, 26, 7, 3.5, accent);
      rr(g, 106, 4, 22, 4, 2, edge);                        // shutter on top
    },
    over(g) {
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath(); g.moveTo(10, 15); g.lineTo(58, 15); g.lineTo(26, 81); g.lineTo(10, 81); g.fill();
      g.font = `9px ${LCD}`; g.fillStyle = '#ffffff';
      g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(15, 20.4, 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.fillText('REC', 19, 23);
      g.strokeStyle = '#ffffff'; g.lineWidth = 0.7; g.strokeRect(80, 18, 12, 5); g.fillRect(92, 19.4, 1.2, 2.2);
      for (let i = 0; i < 3; i++) g.fillRect(81.2 + i * 3.6, 19.2, 2.6, 2.6);
      g.fillStyle = '#ff9a3c'; g.fillText("03 10 '03", 72, 78);
    },
  };
}

const drawnHolders = [
  digicam('digicam-silver', 'Silver digicam', ['#f6f7fb', '#c7cbd8', '#eef0f6'], '#8f95a8', '#ff4fa3'),
  digicam('digicam-pink', 'Pink digicam', ['#ffd6ec', '#ff8cc6', '#ffc1e2'], '#c2307a', '#7fb3ff'),
  {
    id: 'flip-phone', name: 'Flip phone', aspect: 0.52, accepts: 'photo', window: { x: 8, y: 9, w: 36, h: 30, r: 1.5 },
    under(g) {
      shadow(g, 8, 3, 0.3);
      const pink = lgrad(g, 0, 0, 52, 0, [[0, '#ff9fd0'], [0.45, '#ffd3ea'], [1, '#e85aa4']]);
      rr(g, 2, 1, 48, 48, 9, pink);
      rr(g, 2, 51, 48, 48, 9, pink);
      clearShadow(g);
      rr(g, 13, 46, 26, 8, 3, '#c2307a');                    // hinge
      rr(g, 6, 6, 40, 36, 3, '#1f2030');
      g.fillStyle = '#7a2a58'; rr(g, 22, 3, 8, 1.6, 0.8, '#7a2a58');
      // keypad
      g.fillStyle = '#fff3fa';
      rr(g, 14, 57, 24, 9, 4.5, '#fff3fa');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) rr(g, 8 + c * 13, 70 + r * 7, 10, 5, 2.5, 'rgba(255,255,255,0.85)');
      g.fillStyle = '#c2307a'; g.font = `5px ${ROUND}`; g.fillText('♥', 24.2, 63.4);
    },
    over(g) {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.beginPath(); g.moveTo(8, 9); g.lineTo(28, 9); g.lineTo(14, 39); g.lineTo(8, 39); g.fill();
      g.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) g.fillRect(10 + i * 1.5, 13 - i * 0.9, 1, 1 + i * 0.9);
      g.font = `5px ${LCD}`; g.fillText('12:03', 32, 13.5);
    },
  },
  {
    id: 'mp3', name: 'mp3 player', aspect: 0.6, accepts: 'photo', window: { x: 8, y: 8, w: 44, h: 40, r: 2 },
    under(g) {
      shadow(g, 8, 3, 0.28);
      rr(g, 1, 1, 58, 98, 10, lgrad(g, 0, 0, 60, 100, [[0, '#ffffff'], [0.6, '#eef0f6'], [1, '#d7dbe6']]));
      clearShadow(g);
      g.strokeStyle = '#b9bfcf'; g.lineWidth = 0.8; g.stroke();
      rr(g, 6, 6, 48, 46, 3, '#202230');
      const cx = 30, cy = 76;
      g.fillStyle = '#e8eaf2'; g.beginPath(); g.arc(cx, cy, 18, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c9cede'; g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, 7, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#8f95a8'; g.font = `5px ${ROUND}`; g.textAlign = 'center';
      g.fillText('MENU', cx, cy - 11); g.fillText('▶❙❙', cx, cy + 14); g.fillText('◀◀', cx - 12, cy + 1.8); g.fillText('▶▶', cx + 12, cy + 1.8);
      g.textAlign = 'start';
    },
    over(g) {
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(8, 41, 44, 7);
      g.fillStyle = '#202230'; g.font = `5.5px ${LCD}`; g.fillText('> now playing: u+me', 9.5, 46.2, 41);
      g.fillStyle = '#ff4fa3'; g.fillRect(9.5, 47, 20, 0.8);
    },
  },
  {
    id: 'os-window', name: 'Photo window', aspect: 1.12, accepts: 'photo', window: { x: 4, y: 15, w: 104, h: 81 },
    under(g) {
      shadow(g, 6, 3, 0.3);
      g.fillStyle = '#d8dcea'; g.fillRect(0, 0, 112, 100);
      clearShadow(g);
      g.fillStyle = lgrad(g, 0, 0, 112, 0, [[0, '#4f6bff'], [1, '#a77bff']]);
      g.fillRect(2, 2, 108, 11);
      g.fillStyle = '#fff'; g.font = `600 7px ${ROUND}`; g.fillText('photo.jpg', 6, 10);
      for (const [i, c] of [['×', '#ff6fae'], ['□', '#d8dcea'], ['_', '#d8dcea']].entries()) {
        const x = 100 - i * 10;
        rr(g, x, 4, 8, 7, 1.5, c[1]);
        g.fillStyle = i === 0 ? '#fff' : '#3a3f5c'; g.font = `7px ${ROUND}`; g.fillText(c[0], x + 2, 10);
      }
      g.strokeStyle = '#8f95a8'; g.lineWidth = 0.8; g.strokeRect(0.5, 0.5, 111, 99);
      g.fillStyle = '#9aa6c8'; g.fillRect(3, 14, 106, 83);
    },
  },
  {
    id: 'crt', name: 'CRT "on the internet"', aspect: 1.05, accepts: 'photo', window: { x: 15, y: 13, w: 75, h: 56, r: 4 },
    under(g) {
      shadow(g, 8, 3, 0.3);
      rr(g, 3, 2, 99, 80, 9, lgrad(g, 0, 0, 0, 82, [[0, '#f2efe6'], [1, '#d8d3c4']]));
      rr(g, 30, 82, 45, 8, 2, '#cbc5b4');
      rr(g, 18, 89, 69, 9, 3, '#e2ddcd');
      clearShadow(g);
      rr(g, 10, 8, 85, 66, 6, '#3a3d4c');
      g.fillStyle = '#7a7466'; g.font = `5px ${ROUND}`; g.fillText('on the internet', 14, 79.5);
      g.fillStyle = '#58d68d'; g.beginPath(); g.arc(90, 78, 1.6, 0, Math.PI * 2); g.fill();
    },
    over(g) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = 13; y < 69; y += 1.6) g.fillRect(15, y, 75, 0.5);
      const gl = g.createRadialGradient(52, 41, 10, 52, 41, 52);
      gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(120,180,255,0.28)');
      g.fillStyle = gl; g.fillRect(15, 13, 75, 56);
    },
  },
  {
    id: 'sticker-strip', name: 'Sticker strip', aspect: 0.4, accepts: 'strip', window: { x: 4, y: 4, w: 32, h: 92, r: 1 },
    under(g) {
      shadow(g, 6, 2, 0.28);
      rr(g, 0, 0, 40, 100, 3, '#ffffff');
      clearShadow(g);
      g.strokeStyle = '#ff9fd0'; g.lineWidth = 1.2; g.setLineDash([2, 1.6]); g.strokeRect(1.5, 1.5, 37, 97); g.setLineDash([]);
    },
    over(g) {
      g.fillStyle = 'rgba(255,140,198,0.8)'; g.save(); g.translate(20, 2); g.rotate(-0.08); g.fillRect(-9, -3, 18, 6); g.restore();
    },
  },
  {
    id: 'candybar', name: 'Candy-bar phone', aspect: 0.44, accepts: 'photo', window: { x: 8, y: 17, w: 28, h: 26, r: 1 },
    under(g) {
      shadow(g, 8, 3, 0.3);
      rr(g, 33, 0, 5, 10, 2, '#9aa3b8');                                  // antenna stub
      rr(g, 2, 6, 40, 93, 10, lgrad(g, 0, 0, 44, 0, [[0, '#a9c6ff'], [0.45, '#e3edff'], [1, '#7fa2e8']]));
      clearShadow(g);
      rr(g, 5, 13, 34, 34, 4, '#1f2030');
      g.fillStyle = '#5d79b8'; rr(g, 16, 9, 12, 1.6, 0.8, '#5d79b8');        // speaker
    },
    over(g) {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.beginPath(); g.moveTo(8, 17); g.lineTo(22, 17); g.lineTo(12, 43); g.lineTo(8, 43); g.fill();
      g.fillStyle = '#fff'; g.font = `5px ${LCD}`; g.fillText('xoxo', 10, 21.4);
      for (let i = 0; i < 4; i++) g.fillRect(28 + i * 1.4, 21 - i * 0.8, 0.9, 0.9 + i * 0.8);
      // the nav key and soft keys
      rr(g, 16, 50, 12, 7, 3.5, '#ffffff');
      g.fillStyle = '#ff6fb5'; g.beginPath(); g.arc(22, 53.5, 1.6, 0, Math.PI * 2); g.fill();
      rr(g, 6, 51, 8, 4, 2, 'rgba(255,255,255,0.75)'); rr(g, 30, 51, 8, 4, 2, 'rgba(255,255,255,0.75)');
      g.fillStyle = '#4a6bb0'; g.font = `600 3.2px ${ROUND}`;
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
      keys.forEach((k, i) => {
        const x = 7 + (i % 3) * 10.5, y = 61 + Math.floor(i / 3) * 8;
        rr(g, x, y, 9, 6, 3, 'rgba(255,255,255,0.88)');
        g.fillStyle = '#4a6bb0'; g.textAlign = 'center'; g.fillText(k, x + 4.5, y + 4.3); g.textAlign = 'left';
      });
      g.fillStyle = 'rgba(255,255,255,0.35)'; rr(g, 5, 8, 3, 30, 1.5, 'rgba(255,255,255,0.35)');
    },
  },
];

// ---- extra stickers ---------------------------------------------------------------------------------------------------
const drawnStickers = [
  {
    id: 'chrome-heart', name: 'Chrome heart', aspect: 1.1,
    draw(g) {
      const heart = () => { g.beginPath(); g.moveTo(55, 92); g.bezierCurveTo(5, 60, 2, 22, 28, 12); g.bezierCurveTo(42, 7, 52, 16, 55, 26); g.bezierCurveTo(58, 16, 68, 7, 82, 12); g.bezierCurveTo(108, 22, 105, 60, 55, 92); g.closePath(); };
      heart(); g.fillStyle = lgrad(g, 0, 0, 0, 100, [[0, '#ffffff'], [0.35, '#b6bdd0'], [0.55, '#59607a'], [0.7, '#e7eaf3'], [1, '#9aa1b8']]); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(32, 30, 10, 5, -0.6, 0, Math.PI * 2); g.fill();
    },
  },
  {
    id: 'balloon-dog', name: 'Balloon dog', aspect: 1.2,
    draw(g) {
      const pink = (x, y, rx, ry, a = 0) => {
        g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
        g.fillStyle = lgrad(g, x - rx, y - ry, x + rx, y + ry, [[0, '#ffd1ea'], [0.5, '#ff6fb5'], [1, '#c2307a']]); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.25, ry * 0.18, a, 0, Math.PI * 2); g.fill();
      };
      pink(30, 88, 6, 10); pink(48, 88, 6, 10); pink(80, 88, 6, 10); pink(98, 88, 6, 10);
      pink(64, 66, 36, 12); pink(104, 50, 7, 14, 0.5); pink(24, 44, 10, 18, -0.3);
      pink(14, 22, 12, 7, -0.5); pink(34, 18, 7, 12, 0.2);
    },
  },
  ...[['not-your-baby', 'not your baby', '#ff4fa3'], ['that-girl', 'that girl', '#7f6bff'], ['angel', 'angel', '#7fb3ff']].map(([id, text, c]) => ({
    id, name: `"${text}"`, aspect: text.length > 6 ? 3.6 : 2.2,
    draw(g) {
      const w = 100 * (text.length > 6 ? 3.6 : 2.2);
      g.font = `700 64px ${ROUND}`;
      const fit = Math.min(64, (64 * (w - 40)) / g.measureText(text).width);
      g.font = `700 ${fit}px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 18; g.strokeStyle = '#ffffff'; g.strokeText(text, w / 2, 54);
      g.lineWidth = 6; g.strokeStyle = c; g.strokeText(text, w / 2, 54);
      g.fillStyle = lgrad(g, 0, 20, 0, 85, [[0, '#ffffff'], [0.45, '#e6e8f2'], [0.55, '#a9afc4'], [1, '#ffffff']]);
      g.fillText(text, w / 2, 54);
      sparkle(g, w - 16, 18, 11, c);
    },
  })),
  {
    id: 'sparkle-cloud', name: 'Sparkle cloud', aspect: 1.6,
    draw(g) {
      g.fillStyle = '#ffffff';
      g.beginPath();
      for (const [x, y, r] of [[50, 60, 26], [80, 50, 30], [112, 60, 26], [65, 72, 22], [98, 74, 22]]) g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#c6a6e8'; g.lineWidth = 3; g.stroke();
      sparkle(g, 28, 22, 12, '#ff4fa3'); sparkle(g, 140, 20, 9, '#7fb3ff'); sparkle(g, 132, 88, 7, '#ff9fd0');
    },
  },
  {
    id: 'eight-ball-y2k', name: '8-ball', aspect: 1,
    draw(g) {
      g.fillStyle = lgrad(g, 10, 10, 90, 90, [[0, '#5a5f7a'], [0.5, '#1b1f3a'], [1, '#05060c']]);
      g.beginPath(); g.arc(50, 50, 46, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(50, 44, 19, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1b1f3a'; g.font = `700 26px ${ROUND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', 50, 45);
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(30, 24, 12, 6, -0.6, 0, Math.PI * 2); g.fill();
    },
  },
];

// ---- templates (9:16 page; x, y centre and w are fractions of the page) ----------------------------------------------
// Photo pieces (from the owner's pictures) come first in each drawer.
export const backgrounds = [...imageBackgrounds, ...drawnBackgrounds];
export const holders = [...imageHolders, ...drawnHolders];
export const stickers = [...imageStickers, ...drawnStickers];

// Text, Y2K: glossy bubble letters, an LCD date screen, a chat bubble, a pixel window title.
const LCD_PAD = 30;
export const textStyles = [
  { id: 'bubble', name: 'Bubble', sample: 'that girl', font: `600 {s}px ${ROUND}`, color: '#ff5fae', lineHeight: 1.05, pad: 20,
    stroke: { color: '#ffffff', width: 12 }, shadow: { color: 'rgba(140,90,220,0.55)', blur: 0, x: 0, y: 8 } },
  { id: 'chrome', name: 'Chrome', sample: 'xoxo', font: `600 {s}px ${ROUND}`, color: '#b9c3d6', lineHeight: 1.05, pad: 18,
    stroke: { color: '#5b6478', width: 5 }, shadow: { color: 'rgba(30,30,60,0.35)', blur: 6, y: 5 },
    draw(g, lines, box) {
      // a metal gradient through the letters
      g.font = this.font.replace('{s}', 100); g.textAlign = 'center'; g.textBaseline = 'middle';
      const lh = 105, top = box.h / 2 - ((lines.length - 1) * lh) / 2;
      lines.forEach((l, i) => {
        const y = top + i * lh;
        g.save(); g.shadowColor = this.shadow.color; g.shadowBlur = 6; g.shadowOffsetY = 5;
        g.lineJoin = 'round'; g.strokeStyle = '#4e566a'; g.lineWidth = 10; g.strokeText(l, box.w / 2, y); g.restore();
        g.fillStyle = lgrad(g, 0, y - 45, 0, y + 45, [[0, '#ffffff'], [0.42, '#c3cbdb'], [0.5, '#6d778c'], [0.62, '#e8ecf4'], [1, '#9aa4b8']]);
        g.fillText(l, box.w / 2, y);
      });
    } },
  { id: 'lcd', name: 'LCD', sample: "03 10 '03", font: `400 {s}px ${LCD}`, color: '#ff9a3c', pad: LCD_PAD, spacing: 6,
    back: { color: '#1c1a26', r: 16, inset: 6, stroke: { color: '#585468', width: 5 } }, shadow: { color: 'rgba(0,0,0,0.3)', blur: 10, y: 5 } },
  { id: 'chat', name: 'Chat bubble', sample: 'brb taking pics <3', font: `400 {s}px ${LCD}`, color: '#2b2b55',
    measure(g, lines) {
      g.font = this.font.replace('{s}', 100);
      return { w: Math.max(...lines.map((l) => g.measureText(l).width)) + 80, h: lines.length * 100 + 90 };
    },
    draw(g, lines, box) {
      const bh = box.h - 30;
      g.save(); g.shadowColor = 'rgba(80,60,140,0.3)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
      g.beginPath(); g.roundRect(6, 6, box.w - 12, bh - 6, 34);
      g.moveTo(54, bh - 2); g.lineTo(40, box.h - 4); g.lineTo(90, bh - 2);
      g.fillStyle = '#ffffff'; g.fill(); g.restore();
      g.strokeStyle = '#8fb3ff'; g.lineWidth = 5; g.beginPath(); g.roundRect(6, 6, box.w - 12, bh - 6, 34); g.stroke();
      g.font = this.font.replace('{s}', 100); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = this.color;
      lines.forEach((l, i) => g.fillText(l, box.w / 2, bh / 2 + 3 - ((lines.length - 1) * 100) / 2 + i * 100));
    } },
];

export const templates = [
  {
    id: 'away-message', name: 'Away message', background: 'iridescent-glass',
    items: [
      { kind: 'text', id: 'bubble', text: 'best friends', x: 0.5, y: 0.08, w: 0.78, rot: -0.04 },
      { kind: 'holder', id: 'pink-digicam', x: 0.42, y: 0.3, w: 0.7, rot: -0.05 },
      { kind: 'text', id: 'chat', text: 'away: out taking pics\nbrb <3', x: 0.66, y: 0.5, w: 0.56, rot: 0.04 },
      { kind: 'holder', id: 'silver-pda', x: 0.3, y: 0.72, w: 0.4, rot: -0.08 },
      { kind: 'text', id: 'lcd', text: "03 10 '03", x: 0.74, y: 0.7, w: 0.36, rot: 0.06 },
      { kind: 'text', id: 'chrome', text: 'xoxo', x: 0.72, y: 0.88, w: 0.34, rot: 0.1 },
      { kind: 'sticker', id: 'butterfly', x: 0.86, y: 0.2, w: 0.16, rot: 0.2 },
    ],
  },
  {
    id: 'text-me', name: 'Text me', background: 'pink-plastic',
    items: [
      { kind: 'holder', id: 'candybar', x: 0.24, y: 0.26, w: 0.3, rot: -0.1 },
      { kind: 'holder', id: 'pink-flip-console', x: 0.7, y: 0.25, w: 0.42, rot: 0.08 },
      { kind: 'holder', id: 'swivel-phone', x: 0.68, y: 0.7, w: 0.46, rot: -0.06 },
      { kind: 'holder', id: 'flip-phone', x: 0.25, y: 0.76, w: 0.3, rot: 0.1 },
      { kind: 'sticker', id: 'xoxo', x: 0.5, y: 0.5, w: 0.36, rot: -0.08 },
      { kind: 'sticker', id: 'pixel-heart', x: 0.88, y: 0.9, w: 0.14, rot: 0.2 },
      { kind: 'sticker', id: 'sparkle', x: 0.1, y: 0.1, w: 0.12, rot: 0 },
    ],
  },
  {
    id: 'camera-roll', name: 'Camera roll', background: 'sequin-waves',
    items: [
      { kind: 'holder', id: 'pink-digicam', x: 0.36, y: 0.17, w: 0.62, rot: -0.08 },
      { kind: 'holder', id: 'blue-compact', x: 0.78, y: 0.42, w: 0.36, rot: 0.1 },
      { kind: 'holder', id: 'rhinestone-mp3', x: 0.28, y: 0.55, w: 0.42, rot: 0.05 },
      { kind: 'holder', id: 'silver-zoom', x: 0.58, y: 0.82, w: 0.62, rot: -0.04 },
      { kind: 'sticker', id: 'chrome-drip-heart', x: 0.85, y: 0.12, w: 0.2, rot: 0.15 },
      { kind: 'sticker', id: 'chrome-star', x: 0.12, y: 0.36, w: 0.16, rot: -0.2 },
      { kind: 'sticker', id: 'animal-star-2', x: 0.82, y: 0.63, w: 0.18, rot: 0.2 },
      { kind: 'sticker', id: 'xoxo-patch', x: 0.24, y: 0.94, w: 0.3, rot: -0.12 },
      { kind: 'sticker', id: 'chrome-balloon-dog', x: 0.14, y: 0.75, w: 0.18, rot: 0 },
    ],
  },
  {
    id: 'digicam-wall', name: 'Digicam wall', background: 'glitter',
    items: [
      { kind: 'holder', id: 'digicam-silver', x: 0.42, y: 0.2, w: 0.72, rot: -0.07 },
      { kind: 'holder', id: 'digicam-pink', x: 0.58, y: 0.47, w: 0.72, rot: 0.06 },
      { kind: 'holder', id: 'flip-phone', x: 0.25, y: 0.78, w: 0.34, rot: -0.12 },
      { kind: 'holder', id: 'mp3', x: 0.72, y: 0.79, w: 0.34, rot: 0.1 },
      { kind: 'sticker', id: 'chrome-heart', x: 0.85, y: 0.08, w: 0.18, rot: 0.2 },
      { kind: 'sticker', id: 'angel', x: 0.28, y: 0.6, w: 0.34, rot: -0.1 },
      { kind: 'sticker', id: 'star-pink', x: 0.12, y: 0.36, w: 0.14, rot: 0.3 },
      { kind: 'sticker', id: 'sparkle', x: 0.9, y: 0.62, w: 0.12, rot: 0 },
    ],
  },
  {
    id: 'online', name: 'Online', background: 'sky',
    items: [
      { kind: 'holder', id: 'crt', x: 0.5, y: 0.25, w: 0.8, rot: 0 },
      { kind: 'holder', id: 'os-window', x: 0.33, y: 0.6, w: 0.56, rot: -0.05 },
      { kind: 'holder', id: 'sticker-strip', x: 0.78, y: 0.7, w: 0.28, rot: 0.07 },
      { kind: 'sticker', id: 'loading', x: 0.36, y: 0.86, w: 0.5, rot: -0.03 },
      { kind: 'sticker', id: 'sparkle-cloud', x: 0.18, y: 0.07, w: 0.3, rot: 0 },
      { kind: 'sticker', id: 'that-girl', x: 0.66, y: 0.44, w: 0.46, rot: 0.06 },
      { kind: 'sticker', id: 'butterfly', x: 0.86, y: 0.08, w: 0.16, rot: 0.3 },
    ],
  },
];
