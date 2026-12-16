// Minimal Editorial: a sunlit white gallery with tall windows on the left,
// a polished concrete floor and framed black-and-white strips on the walls.
// Loaded by the engine (js/booth/scene.js); THREE and helpers are passed in.

export async function buildRoom(THREE, { helpers }) {
  const { canvasTexture, noiseTexture, rng } = helpers;
  const room = new THREE.Group();
  room.name = 'room';

  const plaster = new THREE.MeshStandardMaterial({
    color: '#e8e6e0',
    roughness: 0.95,
    map: noiseTexture(THREE, { base: '#ffffff', amount: 0.03, blotches: 40, seed: 21, repeat: 2 }),
  });
  const trim = new THREE.MeshStandardMaterial({ color: '#f6f5f1', roughness: 0.7 });

  // Floor: pale polished concrete
  const concrete = noiseTexture(THREE, { size: 1024, base: '#cfcac1', amount: 0.05, blotches: 160, seed: 5, repeat: 3 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.55, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  room.add(floor);

  // Back wall and left wall
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), plaster);
  back.position.set(0, 3, -2.6);
  back.receiveShadow = true;
  room.add(back);
  // The window wall faces away from the sun, so give it bounced light.
  const sideMat = plaster.clone();
  sideMat.emissive = new THREE.Color('#e9e6df');
  sideMat.emissiveIntensity = 0.28;
  const side = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), sideMat);
  side.rotation.y = Math.PI / 2;
  side.position.set(-3.5, 3, 2);
  side.receiveShadow = true;
  room.add(side);

  // Skirting boards
  const skirt = (w, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.02), trim);
    m.position.set(x, 0.05, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    room.add(m);
  };
  skirt(24, 0, -2.59, 0);
  skirt(14, -3.49, 2, Math.PI / 2);

  // Tall windows on the left wall: bright panes with white frames
  const sky = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f3f6f8', emissiveIntensity: 1.6 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#fbfbf9', roughness: 0.6 });
  for (const z of [-1.1, 1.3]) {
    const win = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.0), sky);
    win.add(pane);
    const bar = (w, h, x, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frameMat);
      m.position.set(x, y, 0.03);
      win.add(m);
    };
    bar(1.42, 0.08, 0, 1.5); bar(1.42, 0.08, 0, -1.5); bar(0.08, 3.08, -0.67, 0); bar(0.08, 3.08, 0.67, 0);
    bar(0.05, 3.0, 0, 0); bar(1.3, 0.05, 0, 0.55); bar(1.3, 0.05, 0, -0.45);
    // Deep window reveal and sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.3), trim);
    sill.position.set(0, -1.56, 0.12);
    sill.receiveShadow = true;
    win.add(sill);
    win.rotation.y = Math.PI / 2;
    win.position.set(-3.48, 2.05, z);
    room.add(win);
  }

  // Sunlight falling through the windows onto floor and back wall
  const shaft = canvasTexture(THREE, 256, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,248,235,0.0)');
    grad.addColorStop(0.25, 'rgba(255,248,235,0.85)');
    grad.addColorStop(1, 'rgba(255,248,235,0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.clearRect(w * 0.48, 0, w * 0.04, h); // mullion shadow
    g.clearRect(0, h * 0.42, w, h * 0.03);
  });
  const sunMat = new THREE.MeshBasicMaterial({ map: shaft, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const [z, len] of [[-1.1, 4.2], [1.3, 4.8]]) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.25, len), sunMat);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = -0.95;
    patch.position.set(-3.5 + len * 0.36, 0.004, z + len * 0.22);
    room.add(patch);
  }

  // Framed strips on the walls (mat, thin dark frame, B&W portraits)
  const rand = rng(42);
  const portrait = (g, x, y, w, h) => {
    const tone = 40 + rand() * 40;
    const grad = g.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, `rgb(${tone + 140},${tone + 138},${tone + 134})`);
    grad.addColorStop(1, `rgb(${tone + 110},${tone + 108},${tone + 104})`);
    g.fillStyle = grad;
    g.fillRect(x, y, w, h);
    const cx = x + w * (0.42 + rand() * 0.16);
    g.fillStyle = `rgb(${tone},${tone},${tone - 2})`;
    g.beginPath(); // hair / head
    g.ellipse(cx, y + h * 0.42, w * 0.16, h * 0.24, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath(); // shoulders
    g.ellipse(cx, y + h * 1.02, w * 0.38, h * 0.32, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = `rgb(${tone + 130},${tone + 120},${tone + 110})`;
    g.beginPath(); // face
    g.ellipse(cx, y + h * 0.46, w * 0.1, h * 0.15, 0, 0, Math.PI * 2);
    g.fill();
  };
  const framed = (x, y, z, ry = 0, scale = 1) => {
    const fw = 0.62 * scale, fh = 0.86 * scale;
    const art = canvasTexture(THREE, 310, 430, (g, w, h) => {
      g.fillStyle = '#f4f3ef';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fbfbf9';
      const sx = w * 0.33, sw = w * 0.34, sy = h * 0.12, sh = h * 0.76;
      g.fillRect(sx, sy, sw, sh);
      const ph = (sh - 16) / 3 - 4;
      for (let i = 0; i < 3; i++) portrait(g, sx + 6, sy + 8 + i * (ph + 4), sw - 12, ph);
    });
    const group = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.035), new THREE.MeshStandardMaterial({ color: '#34302c', roughness: 0.6 }));
    frame.castShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.04, fh - 0.04), new THREE.MeshStandardMaterial({ map: art, roughness: 0.85 }));
    face.position.z = 0.0185;
    group.add(frame, face);
    group.position.set(x, y, z);
    group.rotation.y = ry;
    room.add(group);
    return group;
  };
  framed(-2.3, 1.55, -2.57);
  framed(1.75, 1.6, -2.57);
  framed(2.65, 1.6, -2.57);
  framed(3.55, 1.6, -2.57);
  framed(4.45, 1.6, -2.57);
  

  // Lighting: soft sun through the windows, bright fill from the room
  const sun = new THREE.DirectionalLight('#fff1dc', 3.4);
  sun.position.set(-6, 5, 2.5);
  sun.target.position.set(0.3, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -4; sun.shadow.camera.right = 4;
  sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 20;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 6;
  const hemi = new THREE.HemisphereLight('#f4f6f8', '#bfb7aa', 0.55);

  return {
    group: room,
    lights: [sun, sun.target, hemi],
    background: '#ecebe7',
    environmentIntensity: 0.3,
    exposure: 1.0,
    // Where the shared booth stands, turned three-quarters to the viewer.
    booth: { position: [0.35, 0, 0], rotationY: -0.2 },
    // Camera framings: the booth slightly right of centre, like the mockup.
    cameras: {
      landscape: { position: [-0.55, 1.45, 6.6], target: [-0.6, 1.1, 0], fov: 38 },
      portrait: { position: [-0.75, 1.45, 7.6], target: [0.3, 1.25, 0], fov: 42 },
    },
  };
}
