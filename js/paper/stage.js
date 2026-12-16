// Live paper landing (large screens): the theme's pop-up room built with the papercraft kit, drawn into the hero.
// The theme pack supplies the world (theme.landing.paper: a module exporting settings(), fonts and build(H)) and its
// baked prints (theme.landing.baked). Hotspot tags (DOM) follow their 3D anchors every frame. The camera orbits:
// drag or arrow keys (when the scene has focus) turn it round the booth and tilt it lower or higher.
//
// mountPaperStage(container, theme, { tags, onHotspot }) -> { playEnter(), dispose(), H, world, report }

import { createHarness } from './harness.js';
import { startBake, endBake, exportBake, bakeReport } from './bake.js';
import { keepInside } from '../booth/tags.js';
import { isMuted } from '../sound.js';

const ORBIT = { yaw: [-38, 38], pitch: [22, 56] };   // degrees the visitor may turn and tilt the view

export async function mountPaperStage(container, theme, { tags = [], onHotspot = () => {} } = {}) {
  const el = document.createElement('div');
  el.className = 'paper-stage';
  el.style.cssText = 'position:absolute;inset:0;overflow:hidden';   // sized before the harness measures it
  container.prepend(el);
  const tagLayer = document.createElement('div');
  tagLayer.className = 'stage-tags';
  tagLayer.append(...tags.map((t) => t.el));

  let H = null, frameId = 0, alive = true;
  const offs = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); offs.push(() => target.removeEventListener(type, fn, opts)); };
  const dispose = () => {
    alive = false;
    cancelAnimationFrame(frameId);
    for (const off of offs.splice(0)) off();
    H?.dispose();
    el.remove();
    tagLayer.remove();
  };

  try {
    const base = theme.base;
    const [mod, mode] = await Promise.all([import(new URL(base + theme.landing.paper, document.baseURI).href), startBake(theme.landing.baked ? base + theme.landing.baked : null)]);
    await Promise.all((mod.fonts ?? []).map((f) => document.fonts.load(f))).catch(() => {});
    if (!alive) return { playEnter: async () => {}, dispose };

    const rect = container.getBoundingClientRect();
    const tall = rect.height > rect.width, coarse = matchMedia('(pointer: coarse)').matches;
    // touch screens (tablets) draw at up to 1.5x: the lens blur costs per pixel, and smooth turning matters more
    H = createHarness({ ...mod.settings({ tall, coarse }), container: el, autoOpen: false, maxPixelRatio: coarse ? 1.5 : 2 });
    const world = mod.build(H);
    H.start();
    const report = bakeReport();
    if (mode === 'record') window.__paperBake = { export: exportBake, report: () => report };
    else { endBake(); window.__paperBake = { report: () => report }; }
    if (report.misses) console.warn(`paper: ${report.misses} prints painted live (the scene changed since the bake): node tools/bake-paper.mjs ${theme.id}`);
    H.sound.muted = isMuted() || theme.landing.paperSound === false;
    H.setOpen(true);
    H.onRestart(() => H.setOpen(true));

    const THREE = H.THREE, canvas = H.renderer.domElement;
    canvas.classList.add('stage-canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${theme.name}: the photobooth room. Drag or use the arrow keys to look around.`);
    container.append(tagLayer);

    // ---- free camera: the harness eases view.yaw / pitch toward tyaw / tpitch; these limits replace its narrow ones
    const V = H.view, yaw0 = V.tyaw, pitch0 = V.tpitch;
    const clampV = () => {
      V.tyaw = Math.min(ORBIT.yaw[1], Math.max(ORBIT.yaw[0], V.tyaw));
      V.tpitch = Math.min(ORBIT.pitch[1], Math.max(ORBIT.pitch[0], V.tpitch));
    };
    window.__paperView = V;   // review captures (tools/)
    let drag = null;
    on(canvas, 'pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: V.tyaw, pitch: V.tpitch, moved: 0 }; canvas.style.cursor = 'grabbing'; });
    on(window, 'pointermove', (e) => {
      if (!drag) { hover(e); return; }
      const k = 110 / Math.min(container.clientWidth, container.clientHeight);   // a short-side drag ~ 110 degrees
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      V.tyaw = drag.yaw - (e.clientX - drag.x) * k;
      V.tpitch = drag.pitch + (e.clientY - drag.y) * k * 0.6;
      clampV();
    });
    on(window, 'pointerup', (e) => {
      const tap = drag && drag.moved < 6;
      drag = null; canvas.style.cursor = '';
      if (tap && hit(e)) onHotspot('enter');
    });
    on(canvas, 'keydown', (e) => {
      const d = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key];
      if (!d) return;
      e.preventDefault(); e.stopPropagation();   // the landing's arrow keys switch themes when the scene has no focus
      V.tyaw += d[0]; V.tpitch += d[1]; clampV();
    });
    on(canvas, 'dblclick', () => { V.tyaw = yaw0; V.tpitch = pitch0; });

    // ---- tapping the booth enters it
    const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
    const targets = (world.interactive ?? []).map((h) => h.group);
    const hit = (e) => {
      const r = canvas.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ptr, H.camera);
      return raycaster.intersectObjects(targets, true).length > 0;
    };
    let hovering = false;
    const hover = (e) => {
      if (e.pointerType !== 'mouse') return;
      const over = hit(e);
      if (over !== hovering) { hovering = over; canvas.style.cursor = over ? 'pointer' : ''; }
    };

    // ---- hotspot tags follow their anchors
    const anchors = tags.filter((t) => t.spot.anchor).map((t) => ({
      ...t, wide: new THREE.Vector3().fromArray(t.spot.anchor), tall: new THREE.Vector3().fromArray(t.spot.anchorPortrait ?? t.spot.anchor),
    }));
    const p = new THREE.Vector3(), shown = performance.now() + 1200;   // tags appear once the room has risen
    const place = () => {
      if (!alive) return;
      const r = container.getBoundingClientRect(), c = canvas.getBoundingClientRect();
      for (const a of anchors) {
        p.copy(r.height > r.width ? a.tall : a.wide).project(H.camera);
        const visible = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 && performance.now() > shown;
        a.el.style.visibility = visible ? '' : 'hidden';
        a.el.style.left = `${c.left - r.left + ((p.x + 1) / 2) * c.width}px`;
        a.el.style.top = `${c.top - r.top + ((1 - p.y) / 2) * c.height}px`;
        keepInside(a.el, r);
      }
      frameId = requestAnimationFrame(place);
    };
    place();

    return {
      H, world, report,
      playEnter() {
        if (!world.enter?.length) return Promise.resolve();
        world.enter.forEach((h, i) => H.fold(h, false, i * 0.08));   // the curtain folds away
        return new Promise((r) => setTimeout(r, 900));
      },
      dispose,
    };
  } catch (err) {
    dispose();
    throw err;
  }
}
