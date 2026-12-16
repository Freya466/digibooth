// The base photobooth every theme shares (option A). Themes re-dress it
// through theme.json "booth" settings: colours, materials, sign, curtain.
// Units are metres. The booth stands on y = 0, centred on x = 0, front at +z.

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTexture, noiseTexture } from './helpers.js';

const W = 1.9;       // overall width
const H = 2.0;       // wall height (roof sits on top)
const D = 1.25;      // depth
const FRONT = D / 2; // z of the front face
const OPEN_L = -0.17; // opening, left edge
const OPEN_R = 0.85;  // opening, right edge (inside of the right wall)

export const BOOTH_DEFAULTS = {
  body: '#f3f2ee',
  bodyRoughness: 0.55,
  bodyMetalness: 0,
  inner: '#ebe6dc',
  curtain: '#cfc5b4',
  rod: '#a19d94',
  light: '#7a2e35',
  sign: 'Enter',
  signFont: 'Georgia',
  signColor: '#111111',
  signPaper: '#f7f6f2',
  innerGlow: '#fff1dc',
};

export async function buildBooth(THREE, settings = {}) {
  const cfg = { ...BOOTH_DEFAULTS, ...settings };
  const booth = new THREE.Group();
  booth.name = 'booth';
  const interactive = []; // { object, hotspot }

  const body = new THREE.MeshStandardMaterial({
    color: cfg.body,
    roughness: cfg.bodyRoughness,
    metalness: cfg.bodyMetalness,
    map: noiseTexture(THREE, { base: '#ffffff', amount: 0.025, seed: 3 }),
  });
  const inner = new THREE.MeshStandardMaterial({ color: cfg.inner, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.4 });

  const add = (geo, mat, x, y, z, parent = booth) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const rounded = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);

  // Shell
  const plinthH = 0.08;
  add(rounded(W + 0.04, plinthH, D + 0.04, 0.03), body, 0, plinthH / 2, 0);
  const leftW = OPEN_L + W / 2;
  add(rounded(leftW, H, D, 0.06), body, -W / 2 + leftW / 2, plinthH + H / 2, 0);
  add(rounded(W / 2 - OPEN_R, H, D, 0.04), body, (OPEN_R + W / 2) / 2, plinthH + H / 2, 0);
  add(new THREE.BoxGeometry(OPEN_R - OPEN_L + 0.02, H, 0.05), inner, (OPEN_L + OPEN_R) / 2, plinthH + H / 2, -D / 2 + 0.05);
  add(rounded(W + 0.08, 0.16, D + 0.08, 0.07), body, 0, plinthH + H + 0.06, 0);
  // Interior floor and ceiling
  add(new THREE.BoxGeometry(OPEN_R - OPEN_L, 0.02, D - 0.1), inner, (OPEN_L + OPEN_R) / 2, plinthH + 0.01, 0);

  // Interior: lit panel, screen with lens, console, seat
  const glow = new THREE.MeshStandardMaterial({ color: cfg.innerGlow, emissive: cfg.innerGlow, emissiveIntensity: 1.4 });
  add(new THREE.BoxGeometry(0.06, 0.95, 0.02), glow, OPEN_L + 0.2, plinthH + 1.35, -D / 2 + 0.09);
  add(new THREE.BoxGeometry(0.06, 0.95, 0.02), glow, OPEN_L + 0.2, plinthH + 1.35, -D / 2 + 0.09).position.x = OPEN_R - 0.12;
  const screen = add(rounded(0.42, 0.32, 0.05, 0.015), inner, (OPEN_L + OPEN_R) / 2, plinthH + 1.45, -D / 2 + 0.1);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24).rotateX(Math.PI / 2), dark, screen.position.x, screen.position.y + 0.08, screen.position.z + 0.035);
  add(new THREE.BoxGeometry(0.3, 0.14, 0.004), new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.2 }),
    screen.position.x, screen.position.y - 0.04, screen.position.z + 0.027);
  add(rounded(0.5, 0.1, 0.32, 0.02), inner, (OPEN_L + OPEN_R) / 2, plinthH + 0.98, -D / 2 + 0.26).rotation.x = 0.35;
  add(rounded(0.6, 0.45, 0.4, 0.03), inner, (OPEN_L + OPEN_R) / 2 + 0.1, plinthH + 0.225, 0.05);

  const warm = new THREE.PointLight(cfg.innerGlow, 2.2, 3, 2);
  warm.position.set((OPEN_L + OPEN_R) / 2, plinthH + 1.75, -0.1);
  booth.add(warm);

  // Sign placard on the left panel, printed with visible thickness
  const signFont = `"${cfg.signFont}"`;
  await document.fonts?.load(`200px ${signFont}`).catch(() => {});
  const signTex = canvasTexture(THREE, 512, 680, (g, w, h) => {
    g.fillStyle = cfg.signPaper;
    g.fillRect(0, 0, w, h);
    g.fillStyle = cfg.signColor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `150px ${signFont}, Georgia, serif`;
    g.fillText(cfg.sign, w / 2, h / 2);
  });
  const placard = new THREE.Group();
  const signEdge = new THREE.MeshStandardMaterial({ color: '#dcd9d1', roughness: 0.6 });
  add(new THREE.BoxGeometry(0.42, 0.56, 0.02), signEdge, 0, 0, 0, placard);
  const signFace = add(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 }), 0, 0, 0.0101, placard);
  placard.position.set(-W / 2 + leftW / 2, plinthH + 1.42, FRONT + 0.011);
  booth.add(placard);
  interactive.push({ object: placard, hotspot: 'enter' });

  // Print slot with status light and a strip poking out
  const slot = new THREE.Group();
  add(rounded(0.3, 0.2, 0.08, 0.02), body, 0, 0, 0, slot);
  add(new THREE.BoxGeometry(0.2, 0.025, 0.02), dark, 0, -0.02, 0.035, slot);
  const lightMat = new THREE.MeshStandardMaterial({ color: cfg.light, emissive: cfg.light, emissiveIntensity: 0.9 });
  add(new THREE.BoxGeometry(0.16, 0.022, 0.02), lightMat, 0, 0.07, 0.034, slot);
  const stripTex = canvasTexture(THREE, 128, 512, (g, w, h) => {
    g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const grad = g.createLinearGradient(0, 14 + i * 120, 0, 120 + i * 120);
      grad.addColorStop(0, '#9a9a98'); grad.addColorStop(1, '#4a4a48');
      g.fillStyle = grad; g.fillRect(12, 14 + i * 120, w - 24, 104);
    }
  });
  const paper = add(new THREE.PlaneGeometry(0.11, 0.14), new THREE.MeshStandardMaterial({ map: stripTex, roughness: 0.6, side: THREE.DoubleSide }), 0, -0.1, 0.05, slot);
  paper.rotation.x = -0.35;
  slot.position.set(-W / 2 + leftW / 2, plinthH + 0.78, FRONT + 0.03);
  booth.add(slot);

  // Curtain rod and curtain
  add(new THREE.CylinderGeometry(0.012, 0.012, OPEN_R - OPEN_L, 12).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: cfg.rod, metalness: 0.6, roughness: 0.35 }),
    (OPEN_L + OPEN_R) / 2, plinthH + H - 0.06, FRONT - 0.04);

  const curtainW = 0.62;
  const curtainH = H - 0.12;
  const curtainGeo = new THREE.PlaneGeometry(curtainW, curtainH, 90, 12);
  const base = Float32Array.from(curtainGeo.attributes.position.array);
  const linen = noiseTexture(THREE, { base: cfg.curtain, amount: 0.07, seed: 11 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: linen, roughness: 0.95, side: THREE.DoubleSide });
  const curtain = new THREE.Mesh(curtainGeo, curtainMat);
  curtain.castShadow = true;
  curtain.receiveShadow = true;
  const curtainRight = OPEN_R - 0.02;
  curtain.position.set(curtainRight - curtainW / 2, plinthH + H - 0.07 - curtainH / 2, FRONT - 0.06);
  booth.add(curtain);
  interactive.push({ object: curtain, hotspot: 'enter' });

  let open = 0; // 0 = hanging normally, 1 = pulled aside
  function shapeCurtain(t) {
    const pos = curtainGeo.attributes.position;
    const gather = 1 - open * 0.6; // pull the cloth toward the right wall
    for (let i = 0; i < pos.count; i++) {
      const x0 = base[i * 3];
      const y0 = base[i * 3 + 1];
      const u = (x0 + curtainW / 2) / curtainW; // 0 left edge, 1 right edge
      const hang = 1 - (y0 + curtainH / 2) / curtainH; // 0 top, 1 bottom
      const x = curtainW / 2 - (curtainW / 2 - x0) * gather;
      // Irregular folds, like real linen: a few waves with different lengths,
      // deeper toward the hem where the cloth hangs free.
      const depth = (0.022 + open * 0.03) * (0.75 + 0.35 * hang);
      const folds = (Math.sin(u * Math.PI * 9.0 + 0.4) + 0.55 * Math.sin(u * Math.PI * 15.7 + 1.9) + 0.35 * Math.sin(u * Math.PI * 4.1 + 2.6)) * depth;
      const sway = Math.sin(t * 0.9 + u * 3.1) * 0.008 * hang * hang;
      pos.setXYZ(i, x, y0, folds + sway);
    }
    pos.needsUpdate = true;
    curtainGeo.computeVertexNormals();
  }
  shapeCurtain(0);

  return {
    group: booth,
    interactive,
    update(t) { shapeCurtain(t); },
    setOpen(v) { open = Math.max(0, Math.min(1, v)); },
    get open() { return open; },
    hover(on) { placard.position.z = FRONT + 0.011 + (on ? 0.012 : 0); signFace.material.emissive?.set(on ? '#222' : '#000'); },
  };
}
