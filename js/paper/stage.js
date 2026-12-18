// Live paper landing (large screens): the theme's pop-up room built with the papercraft kit, drawn into the hero.
// The theme pack supplies the world (theme.landing.paper: a module exporting settings(), fonts and build(H)) and its
// baked prints (theme.landing.baked). Hotspot tags (DOM) follow their 3D anchors every frame. The camera orbits:
// drag or arrow keys (when the scene has focus) turn it round the booth and tilt it lower or higher.
//
// The way in is the booth's curtain: hovering peeks it open, a tap draws it and the view moves toward the doorway.
// Until the visitor does anything, the curtain sways now and then as a hint. door (optional) is an invisible,
// focusable button kept over the doorway (theme.entrance.door corners) for keyboards and screen readers.
//
// mountPaperStage(container, theme, { tags, door, onHotspot }) -> { playEnter(), dispose(), H, world, report }

import { createHarness } from './harness.js';
import { startBake, endBake, exportBake, bakeReport } from './bake.js';
import { keepInside } from '../booth/tags.js';
import { isMuted } from '../sound.js';

const ORBIT = { yaw: [-38, 38], pitch: [22, 56] };   // degrees the visitor may turn and tilt the view

export async function mountPaperStage(container, theme, { tags = [], door = null, onHotspot = () => {} } = {}) {
  const el = document.createElement('div');
  el.className = 'paper-stage';
  el.style.cssText = 'position:absolute;inset:0;overflow:hidden';   // sized before the harness measures it
  container.prepend(el);
  const tagLayer = document.createElement('div');
  tagLayer.className = 'stage-tags';
  tagLayer.append(...tags.map((t) => t.el));
  if (door) tagLayer.append(door);

  let H = null, frameId = 0, alive = true, dropDebug = null;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const offs = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); offs.push(() => target.removeEventListener(type, fn, opts)); };
  const dispose = () => {
    alive = false;
    cancelAnimationFrame(frameId);
    for (const t of timers) clearTimeout(t);
    for (const off of offs.splice(0)) off();
    dropDebug?.(); dropDebug = null;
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
    const opts = mod.settings({ tall, coarse });
    // tablets: no MSAA and a float depth texture, so the focus blur doesn't band on iPad Safari (see PaperPost)
    if (coarse) opts.lens = { ...opts.lens, samples: 0, depthFloat: true };
    // ?depth=24 (no float depth) or msaa (the kit's original: multisampled, 24-bit), for a test on a real device
    const DEPTH = new URLSearchParams(location.search).get('depth');
    if (DEPTH === '24') opts.lens = { ...opts.lens, samples: 0, depthFloat: false };
    if (DEPTH === 'msaa') opts.lens = { ...opts.lens, samples: 4, depthFloat: false };
    // ?lens=ao:0,maxBlur:0 overrides lens settings for a test on a real device (e.g. iPad Safari streaks)
    for (const kv of (new URLSearchParams(location.search).get('lens') ?? '').split(',').filter(Boolean)) {
      const [k, v] = kv.split(':'); if (k && v !== undefined) opts.lens = { ...opts.lens, [k]: v === 'true' ? true : v === 'false' ? false : +v };
    }
    const SP = new URLSearchParams(location.search);
    H = createHarness({ ...opts, container: el, autoOpen: false, maxPixelRatio: +SP.get('pr') || (coarse ? 1.5 : 2) });
    const world = mod.build(H);
    H.start();
    if (SP.has('debug')) import('./debug.js').then((m) => m.mountDebug(el, H)).then((off) => { if (alive) dropDebug = off; else off(); }).catch((e) => console.warn('debug panel', e));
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
      if (over !== hovering) { hovering = over; canvas.style.cursor = over ? 'pointer' : ''; peek(over); }
    };

    // ---- the curtain: a peek on hover or focus, a sway now and then until the visitor does anything
    const curtain = world.enter ?? [];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let entering = false, touched = false;
    const peek = (on) => {
      if (on) touched = true;
      if (!entering) curtain.forEach((h, i) => h.set(on ? 0.8 - i * 0.04 : 1, i * 0.05));
    };
    const sway = () => {
      if (touched || entering || !alive) return;
      curtain[0]?.set(0.86, 0);
      later(() => { if (!entering && !touched) curtain[0]?.set(1, 0); }, 380);
      later(sway, 7000);
    };
    if (!reduced && curtain.length) later(sway, 4200);   // after the room has popped up
    on(canvas, 'pointerdown', () => { touched = true; });
    if (door) {
      on(door, 'focus', () => peek(true));
      on(door, 'blur', () => peek(false));
    }

    // ---- hotspot tags follow their anchors
    const anchors = tags.filter((t) => t.spot.anchor).map((t) => ({
      ...t, wide: new THREE.Vector3().fromArray(t.spot.anchor), tall: new THREE.Vector3().fromArray(t.spot.anchorPortrait ?? t.spot.anchor),
    }));
    const p = new THREE.Vector3(), shown = performance.now() + 1200;   // tags appear once the room has risen
    const doorPts = (theme.entrance?.door ?? []).map((q) => new THREE.Vector3().fromArray(q));
    let doorBox = null;
    const place = () => {
      if (!alive) return;
      const r = container.getBoundingClientRect(), c = canvas.getBoundingClientRect();
      if (door && doorPts.length) {   // the doorway's screen box
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const q of doorPts) {
          p.copy(q).project(H.camera);
          const x = c.left - r.left + ((p.x + 1) / 2) * c.width, y = c.top - r.top + ((1 - p.y) / 2) * c.height;
          x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        }
        doorBox = { x0, y0, x1, y1 };
        Object.assign(door.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
      }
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
        entering = true;
        curtain.forEach((h, i) => H.fold(h, false, i * 0.08));   // the curtain is drawn
        if (!reduced && doorBox) {   // and the view moves toward the doorway
          el.style.transformOrigin = `${(doorBox.x0 + doorBox.x1) / 2}px ${(doorBox.y0 + doorBox.y1) / 2}px`;
          el.classList.add('entering');
        }
        return new Promise((r) => setTimeout(r, 900));
      },
      dispose,
    };
  } catch (err) {
    dispose();
    throw err;
  }
}
