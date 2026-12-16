// Small helpers shared by the booth and theme room modules.
// Everything takes THREE as a parameter so theme modules don't import it
// themselves (they work in the live page and in the stills renderer alike).

// A texture drawn with the 2D canvas API.
export function canvasTexture(THREE, width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Deterministic pseudo-random numbers, so renders look the same every time.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Speckled noise over a base color: concrete, plaster, paper.
export function noiseTexture(THREE, { size = 512, base = '#cccccc', amount = 0.06, blotches = 0, seed = 7, repeat = 1 } = {}) {
  const tex = canvasTexture(THREE, size, size, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const rand = rng(seed);
    for (let i = 0; i < blotches; i++) {
      const x = rand() * w, y = rand() * h, r = 20 + rand() * size * 0.25;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = rand() > 0.5;
      grad.addColorStop(0, dark ? `rgba(0,0,0,${amount * 0.6})` : `rgba(255,255,255,${amount * 0.8})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rand() - 0.5) * 255 * amount;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// A flat printed cutout with visible card thickness: the printed face on
// the front, a solid edge colour around it. For props that are hard to model.
export function makeCutout(THREE, { texture, width, height, thickness = 0.012, edge = '#e8e6e0' }) {
  const face = new THREE.MeshStandardMaterial({ map: texture, transparent: true, alphaTest: 0.5, roughness: 0.8 });
  const side = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.9 });
  const group = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(width, height), face);
  front.position.z = thickness / 2;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, thickness), side);
  body.scale.set(0.985, 0.985, 1);
  group.add(body, front);
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return group;
}

// Frees GPU memory for everything under `root`.
export function disposeTree(root) {
  root.traverse((obj) => {
    obj.geometry?.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      for (const value of Object.values(m)) if (value?.isTexture) value.dispose();
      m.dispose();
    }
  });
}
