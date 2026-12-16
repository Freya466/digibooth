// Live 3D landing (large screens). Drag to look around; tap the curtain or
// sign to enter. Hotspot tags (DOM) follow their 3D anchors every frame.

import { THREE, buildLanding } from './scene.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { keepInside } from './tags.js';

const LOOK_RANGE = 0.32; // radians either side of the starting angle
const TILT_RANGE = 0.1;

export async function mountStage3D(container, theme, { tags, onHotspot }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.domElement.className = 'stage-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const land = await buildLanding(renderer, theme);
  container.prepend(renderer.domElement);
  const tagLayer = document.createElement('div');
  tagLayer.className = 'stage-tags';
  tagLayer.append(...tags.map((t) => t.el));
  container.append(tagLayer);

  const rect = () => container.getBoundingClientRect();
  let { camera, target } = land.makeCamera(rect().width / Math.max(1, rect().height));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.45;
  function limitControls() {
    const az = controls.getAzimuthalAngle();
    const polar = controls.getPolarAngle();
    controls.minAzimuthAngle = az - LOOK_RANGE;
    controls.maxAzimuthAngle = az + LOOK_RANGE;
    controls.minPolarAngle = polar - TILT_RANGE;
    controls.maxPolarAngle = polar + TILT_RANGE;
  }
  controls.update();
  limitControls();

  function resize() {
    const { width, height } = rect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const portrait = aspect < 1;
    if (portrait !== camera.aspect < 1) {
      // Orientation changed: switch to the other framing.
      ({ camera, target } = land.makeCamera(aspect));
      controls.object = camera;
      controls.target.copy(target);
      // Clear the old limits before measuring the new starting angle.
      controls.minPolarAngle = 0; controls.maxPolarAngle = Math.PI;
      controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
      controls.update();
      limitControls();
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  // ---- Hotspots ---------------------------------------------------------
  const anchors = tags
    .filter((t) => t.spot.anchor)
    .map((t) => ({
      ...t,
      landscape: new THREE.Vector3().fromArray(t.spot.anchor),
      portrait: new THREE.Vector3().fromArray(t.spot.anchorPortrait ?? t.spot.anchor),
    }));
  const projected = new THREE.Vector3();
  function placeTags() {
    const r = rect();
    const { width, height } = r;
    for (const a of anchors) {
      projected.copy(camera.aspect < 1 ? a.portrait : a.landscape).project(camera);
      const visible = projected.z < 1 && Math.abs(projected.x) < 1.1 && Math.abs(projected.y) < 1.1;
      a.el.style.visibility = visible ? '' : 'hidden';
      a.el.style.left = `${((projected.x + 1) / 2) * width}px`;
      a.el.style.top = `${((1 - projected.y) / 2) * height}px`;
      keepInside(a.el, r);
    }
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const targets = land.booth.interactive.map((i) => i.object);
  function hit(event) {
    const r = rect();
    pointer.set(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const found = raycaster.intersectObjects(targets, true)[0];
    if (!found) return null;
    return land.booth.interactive.find((i) => i.object === found.object || i.object.getObjectById(found.object.id));
  }

  let downAt = null;
  let hovering = false;
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const over = !!hit(e);
    if (over !== hovering) {
      hovering = over;
      renderer.domElement.style.cursor = over ? 'pointer' : '';
      land.booth.hover(over);
    }
  };
  const onDown = (e) => { downAt = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    downAt = null;
    if (moved > 6) return; // that was a drag, not a tap
    const found = hit(e);
    if (found) onHotspot(found.hotspot);
  };
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  // ---- Loop -------------------------------------------------------------
  const timer = new THREE.Timer();
  timer.connect(document);
  let enter = null; // { start, from, to, resolve }
  let running = true;

  renderer.setAnimationLoop((now) => {
    if (!running) return;
    timer.update(now);
    const t = timer.getElapsed();
    if (enter) {
      const k = Math.min(1, (t - enter.start) / 0.9);
      const e = 1 - Math.pow(1 - k, 3);
      land.booth.setOpen(e);
      camera.position.lerpVectors(enter.from, enter.to, e);
      if (k >= 1) { const done = enter.resolve; enter = null; done(); }
    } else {
      controls.update();
    }
    land.booth.update(t);
    renderer.render(land.scene, camera);
    placeTags();
  });

  return {
    // Curtain pulls aside while the camera moves toward the booth.
    playEnter() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
      return new Promise((resolve) => {
        const from = camera.position.clone();
        const to = from.clone().lerp(controls.target, 0.35);
        enter = { start: timer.getElapsed(), from, to, resolve };
      });
    },
    dispose() {
      running = false;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      timer.dispose?.();
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      land.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      tagLayer.remove();
    },
  };
}
