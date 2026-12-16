// The booth: live filtered preview, countdown, burst of four, retake any shot,
// change filter or layout afterwards, then print and save the strip.
//
// Phases: 'shoot' (taking photos) → 'review' (all four taken; retake, tweak)
//         → 'decorate' (frame, stickers, caption, date) → 'result' (printed strip, save / share).

import { h } from '../ui.js';
import { currentTheme } from '../themes.js';
import { load, save } from '../store.js';
import { play, soundToggle, dropToggle } from '../sound.js';
import { FilterRenderer, coverCrop } from '../filters/engine.js';
import { filtersFor, lutFor } from '../filters/registry.js';
import { LAYOUTS, composeStrip, toBlob } from '../strip.js';
import { saveImage, canShareImage, stripFilename } from '../save.js';
import { loadDecor, stickerImage } from '../decor.js';
import { putStrip } from '../gallery-store.js';

const SHOTS = 4;
const TIMERS = [3, 5, 10];
const BETWEEN_SHOTS = 3; // seconds between burst shots after the first
const THUMB = 96;

const CAMERA_ERRORS = {
  NotAllowedError: 'Camera access is blocked. Allow the camera for this site in your browser settings, then reload.',
  NotFoundError: 'No camera was found on this device.',
  NotReadableError: 'Another app is using the camera. Close it, then tap Try again.',
  OverconstrainedError: 'This camera is not available. Tap Flip camera to use the other one.',
  insecure: 'The camera only works over HTTPS. Open Digibooth from its https:// address.',
  unsupported: 'This browser cannot use the camera.',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function mount(root, ctx) {
  const theme = currentTheme();
  const [filters, decor] = await Promise.all([filtersFor(theme), loadDecor(theme)]);
  const savedFilter = load('filter', null);

  const state = {
    phase: 'shoot',
    layout: LAYOUTS[load('layout', 'strip')] ? load('layout', 'strip') : 'strip',
    timer: TIMERS.includes(load('timer', 3)) ? load('timer', 3) : 3,
    filter: filters.find((f) => f.id === savedFilter) ?? filters.find((f) => f.id === theme.defaultFilter) ?? filters[0],
    facing: 'user',
    shots: Array(SHOTS).fill(null),
    selected: null, // index chosen for a retake
    running: false, // countdown / burst in progress
    result: null, // { blob, url }
    galleryId: null, // this strip's gallery entry; a re-print replaces it
    look: {
      frame: decor.frames.some((f) => f.id === load(`frame:${theme.id}`, 'plain')) ? load(`frame:${theme.id}`, 'plain') : 'plain',
      stickers: [], // { key, id, x, y, w, rot }: centre and width as fractions of the print
      caption: '',
      showDate: load('showDate', true),
    },
  };

  let alive = true;
  let stream = null;
  let cameraAttempt = 0;
  let frame = 0;
  let thumbTimer = 0;
  let abortBurst = false;

  // ---- Renderers --------------------------------------------------------
  let preview, offline;
  try {
    preview = new FilterRenderer();
    offline = new FilterRenderer({ preserve: true });
  } catch {
    root.append(h('p.boot', 'This browser cannot show filters (WebGL is off). Try Safari or Chrome.'));
    return () => {};
  }
  preview.canvas.className = 'preview-canvas';
  preview.canvas.setAttribute('aria-hidden', 'true');

  // ---- DOM --------------------------------------------------------------
  const video = h('video', { playsinline: true, muted: true, autoplay: true });
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');

  const status = h('p.camera-status', { role: 'status', hidden: true });
  const retry = h('button.text-button', { type: 'button', hidden: true, onclick: () => startCamera() }, 'Try again');
  const countdown = h('div.countdown', { 'aria-live': 'assertive' });
  const viewfinder = h('div.viewfinder', preview.canvas, countdown, h('div.camera-message', status, retry));
  const caption = h('p.caption');

  const contactItems = Array.from({ length: SHOTS }, (_, i) => {
    const canvas = h('canvas', { width: THUMB, height: THUMB });
    const button = h('button.contact-frame', { type: 'button', onclick: () => selectShot(i) },
      canvas, h('span.contact-number', String(i + 1)));
    return { button, canvas };
  });
  const contact = h('ol.contact', ...contactItems.map((c) => h('li', c.button)));

  const layoutButtons = Object.values(LAYOUTS).map((l) =>
    h('button.choice', { type: 'button', onclick: () => setLayout(l.id), dataset: { value: l.id } },
      h('span.layout-icon', { dataset: { layout: l.id }, 'aria-hidden': 'true' }), l.id === 'strip' ? 'Strip' : 'Grid'));
  const timerButtons = TIMERS.map((t) =>
    h('button.choice', { type: 'button', onclick: () => setTimer(t), dataset: { value: String(t) } }, `${t}s`));
  const filterButtons = filters.map((f) => {
    const canvas = h('canvas', { width: THUMB, height: THUMB, 'aria-hidden': 'true' });
    const button = h('button.filter', { type: 'button', onclick: () => setFilter(f), dataset: { value: f.id, themed: String(f.themed) } },
      canvas, h('span.filter-name', f.name));
    return { filter: f, button, canvas };
  });

  const shutter = h('button.shutter', { type: 'button', onclick: onShutter }, h('span.shutter-label'));
  const flip = h('button.text-button', { type: 'button', onclick: flipCamera }, 'Flip camera');
  const startOver = h('button.text-button', { type: 'button', onclick: resetShots }, 'Start over');

  const controls = h('aside.controls',
    h('div.control-group', h('h2.control-title', 'Layout'), h('div.choices', layoutButtons)),
    h('div.control-group', h('h2.control-title', 'Timer'), h('div.choices', timerButtons)),
    h('div.control-group.filters-group', h('h2.control-title', 'Filter'), h('div.filter-list', filterButtons.map((f) => f.button))),
    h('div.shutter-row', flip, shutter, startOver),
  );

  const booth = h('div.booth', h('section.shoot', viewfinder, caption, contact), controls);

  const resultImg = h('img.result-strip', { alt: 'Your printed photo strip' });
  const saveButton = h('button.shutter.save-button', { type: 'button', onclick: onSave }, h('span.shutter-label', 'Save'));
  const saveNote = h('p.save-note', { role: 'status' });
  const galleryNote = h('p.gallery-note', { hidden: true }, 'Added to your gallery on this device. ', h('a', { href: '#/gallery' }, 'View gallery'));
  const result = h('div.result', { hidden: true },
    h('div.result-print', resultImg),
    h('div.result-actions',
      saveButton,
      saveNote,
      galleryNote,
      h('button.text-button', { type: 'button', onclick: openDecorate }, 'Edit decorations'),
      h('button.text-button', { type: 'button', onclick: backToEdit }, 'Edit photos'),
      h('button.text-button', { type: 'button', onclick: () => { resetShots(); backToEdit(); } }, 'New strip')));

  // ---- Decorate: the print with a sticker layer on top, and the decor controls ----
  const decorPreview = h('canvas.decor-canvas', { 'aria-hidden': 'true' });
  const stickerLayer = h('div.sticker-layer', { onpointerdown: (e) => { if (e.target === stickerLayer) selectSticker(null); } });
  const decorPrint = h('div.decor-print', decorPreview, stickerLayer);
  const decorCaption = h('p.caption', 'Tap a sticker to add it. Drag to move it, use the corner handle to resize and turn it.');
  const frameButtons = decor.frames.map((f) =>
    h('button.choice', { type: 'button', onclick: () => setLook({ frame: f.id }), dataset: { value: f.id } }, f.name));
  const stickerButtons = decor.stickers.map((d) =>
    h('button.sticker-pick', { type: 'button', onclick: () => addSticker(d), 'aria-label': `Add ${d.name}`, title: d.name },
      h('img', { src: stickerImage(d, 96), alt: '' })));
  const captionInput = h('input.caption-input', { type: 'text', maxlength: 32, placeholder: 'Write a caption', 'aria-label': 'Caption',
    oninput: () => setLook({ caption: captionInput.value }, 250) });
  const dateButton = h('button.choice', { type: 'button', onclick: () => setLook({ showDate: !state.look.showDate }) }, 'Date stamp');
  const printButton = h('button.shutter', { type: 'button', dataset: { mode: 'print' }, onclick: () => printStrip() }, h('span.shutter-label', 'Print strip'));
  const decorate = h('div.booth.decorate', { hidden: true },
    h('section.shoot', decorPrint, decorCaption),
    h('aside.controls.decor-controls',
      frameButtons.length > 1 ? h('div.control-group', h('h2.control-title', 'Frame'), h('div.choices', frameButtons)) : null,
      stickerButtons.length ? h('div.control-group', h('h2.control-title', 'Stickers'), h('div.sticker-picks', stickerButtons)) : null,
      h('div.control-group', h('h2.control-title', 'Caption'), captionInput),
      h('div.control-group', h('h2.control-title', 'Date'), h('div.choices', dateButton)),
      h('div.shutter-row',
        h('button.text-button', { type: 'button', onclick: backToEdit }, 'Photos'),
        printButton,
        h('button.text-button', { type: 'button', onclick: () => { state.look.stickers = []; selectSticker(null); drawStickers(); } }, 'Clear stickers'))));

  const flash = h('div.flash', { 'aria-hidden': 'true' });
  const sound = soundToggle();

  root.append(
    h('header.topbar',
      h('button.back', { type: 'button', onclick: () => ctx.go('landing'), 'aria-label': 'Back to the booth' }, '‹ Booth'),
      h('h1.wordmark', 'Digibooth'),
      sound),
    booth,
    decorate,
    result,
    flash,
  );

  // ---- Camera -----------------------------------------------------------
  function stopCamera() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }

  function showError(code) {
    status.textContent = CAMERA_ERRORS[code] ?? 'The camera did not start. Tap Try again.';
    status.hidden = false;
    retry.hidden = code === 'insecure' || code === 'unsupported' || code === 'NotFoundError';
    render();
  }

  async function startCamera() {
    const mine = ++cameraAttempt;
    stopCamera();
    status.hidden = true;
    retry.hidden = true;
    if (!window.isSecureContext) return showError('insecure');
    if (!navigator.mediaDevices?.getUserMedia) return showError('unsupported');
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: state.facing, width: { ideal: 1920 }, height: { ideal: 1440 } },
      });
      if (!alive || mine !== cameraAttempt) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s;
      video.srcObject = s;
      await video.play().catch(() => {});
      render();
      setTimeout(refreshFilterThumbs, 500);
    } catch (err) {
      if (mine === cameraAttempt && alive) showError(err?.name);
    }
  }

  const cameraReady = () => !!stream && video.readyState >= 2 && video.videoWidth > 0;
  const mirrored = () => state.facing === 'user';

  function flipCamera() {
    state.facing = state.facing === 'user' ? 'environment' : 'user';
    startCamera();
  }

  // ---- Live preview loop -------------------------------------------------
  function sizePreview() {
    const rect = viewfinder.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    return { width: Math.max(2, Math.round(rect.width * dpr)), height: Math.max(2, Math.round(rect.height * dpr)) };
  }

  let grainSeed = 0;
  function loop() {
    if (!alive) return;
    if (cameraReady() && state.phase !== 'result') {
      preview.render(video, { ...sizePreview(), flip: mirrored(), seed: (grainSeed = (grainSeed + 1) % 997) });
    }
    frame = requestAnimationFrame(loop);
  }

  // ---- Filters ----------------------------------------------------------
  // Loads the LUT first, then sets the filter. Callers render straight after
  // setFilter(), with no await in between, so a shared renderer can't be
  // switched to another filter mid-render.
  const lutOf = (filter) => lutFor(filter).catch(() => null);
  async function applyFilter(renderer, filter) {
    renderer.setFilter(filter, await lutOf(filter));
  }

  async function setFilter(f) {
    state.filter = f;
    save('filter', f.id);
    await applyFilter(preview, f);
    render();
    refreshContactThumbs();
  }

  // Thumbnails show the live camera through every filter. They refresh every
  // few seconds rather than every frame, to save battery.
  async function refreshFilterThumbs() {
    clearTimeout(thumbTimer);
    if (!alive) return;
    if (cameraReady() && !state.running && state.phase !== 'result') {
      const still = grabFrame(THUMB * 2);
      for (const item of filterButtons) {
        const lut = await lutOf(item.filter);
        offline.setFilter(item.filter, lut);
        offline.render(still, { width: THUMB, height: THUMB, seed: 3 });
        item.canvas.getContext('2d').drawImage(offline.canvas, 0, 0);
      }
    }
    thumbTimer = setTimeout(refreshFilterThumbs, 4000);
  }

  async function refreshContactThumbs() {
    const filter = state.filter;
    const lut = await lutOf(filter);
    offline.setFilter(filter, lut);
    const { aspect } = LAYOUTS[state.layout];
    contactItems.forEach(({ canvas }, i) => {
      const shot = state.shots[i];
      const w = THUMB * 2;
      const hgt = Math.round(w / aspect);
      canvas.width = w;
      canvas.height = hgt;
      const g = canvas.getContext('2d');
      if (!shot) { g.clearRect(0, 0, w, hgt); return; }
      offline.render(shot, { width: w, height: hgt, crop: coverCrop(shot.width, shot.height, w, hgt), seed: i + 1 });
      g.drawImage(offline.canvas, 0, 0);
    });
  }

  // ---- Capture ----------------------------------------------------------
  // Copies the current camera frame, mirrored like the preview. maxSide
  // limits the size (for thumbnails); otherwise full camera resolution.
  function grabFrame(maxSide = Infinity) {
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const g = canvas.getContext('2d');
    if (mirrored()) {
      g.translate(canvas.width, 0);
      g.scale(-1, 1);
    }
    g.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  async function countDown(seconds) {
    for (let n = seconds; n > 0; n--) {
      if (abortBurst || !alive) return false;
      countdown.textContent = String(n);
      countdown.classList.remove('tick');
      void countdown.offsetWidth; // restart the animation
      countdown.classList.add('tick');
      play('countdown');
      await sleep(1000);
    }
    countdown.textContent = '';
    return !abortBurst && alive;
  }

  function fireFlash() {
    flash.classList.remove('on');
    void flash.offsetWidth;
    flash.classList.add('on');
    play('shutter');
  }

  async function takeShot(index, seconds) {
    if (!(await countDown(seconds)) || !cameraReady()) return false;
    fireFlash();
    state.shots[index] = grabFrame();
    await refreshContactThumbs();
    render();
    return true;
  }

  async function onShutter() {
    if (state.running) { abortBurst = true; return; }
    if (!cameraReady()) return;
    if (state.phase === 'review' && state.selected === null) return openDecorate();

    state.running = true;
    abortBurst = false;
    render();
    try {
      if (state.selected !== null) {
        const i = state.selected;
        if (await takeShot(i, state.timer)) state.selected = null;
      } else {
        let first = true;
        for (let i = state.shots.findIndex((s) => !s); i !== -1 && i < SHOTS; i = state.shots.findIndex((s) => !s)) {
          if (!(await takeShot(i, first ? state.timer : BETWEEN_SHOTS))) break;
          first = false;
        }
      }
    } finally {
      state.running = false;
      countdown.textContent = '';
      if (state.shots.every(Boolean)) state.phase = 'review';
      render();
    }
  }

  function selectShot(i) {
    if (state.running || !state.shots[i]) return;
    state.selected = state.selected === i ? null : i;
    render();
  }

  function resetShots() {
    if (state.running) return;
    state.shots = Array(SHOTS).fill(null);
    state.selected = null;
    state.look.stickers = [];
    state.look.caption = '';
    state.galleryId = null;
    captionInput.value = '';
    state.phase = 'shoot';
    refreshContactThumbs();
    render();
  }

  function setLayout(id) {
    if (state.running) return;
    state.layout = id;
    save('layout', id);
    refreshContactThumbs();
    render();
  }

  function setTimer(t) {
    state.timer = t;
    save('timer', t);
    render();
  }

  // ---- Print & save -----------------------------------------------------
  async function printStrip() {
    state.running = true;
    render();
    try {
      const filter = state.filter;
      const canvas = await composeStrip({
        shots: state.shots, layoutId: state.layout, renderer: offline, filter, lut: await lutOf(filter), theme, decor, look: state.look,
      });
      const blob = await toBlob(canvas);
      if (state.result) URL.revokeObjectURL(state.result.url);
      state.result = { blob, url: URL.createObjectURL(blob) };
      resultImg.src = state.result.url;
      resultImg.dataset.layout = state.layout;
      result.dataset.print = theme.print?.style ?? 'feed';
      saveButton.querySelector('.shutter-label').textContent = canShareImage(blob) ? 'Save to Photos' : 'Download';
      saveNote.textContent = '';
      galleryNote.hidden = true;
      putStrip({ id: state.galleryId, blob, theme: theme.id, layout: state.layout, filter: filter.id }).then((id) => {
        if (!alive || !id) return;
        state.galleryId = id;
        galleryNote.hidden = false;
      });
      state.phase = 'result';
      stopCamera();
      play('print');
    } catch (err) {
      console.error(err);
      decorCaption.textContent = 'The strip could not be printed. Tap Print strip to try again.';
    } finally {
      state.running = false;
      render();
    }
  }

  async function onSave() {
    if (!state.result) return;
    const outcome = await saveImage(state.result.blob, stripFilename());
    saveNote.textContent = {
      shared: 'Saved.',
      downloaded: 'Downloaded to your device.',
      cancelled: '',
    }[outcome];
    if (outcome !== 'cancelled') play('save');
  }

  function backToEdit() {
    state.phase = state.shots.every(Boolean) ? 'review' : 'shoot';
    render();
    startCamera();
  }

  // ---- Decorate ---------------------------------------------------------
  const PREVIEW_SCALE = 0.34;
  let previewJob = 0, lookTimer = 0, stickerKey = 0, selectedKey = null;

  function openDecorate() {
    if (!state.shots.every(Boolean)) return;
    state.phase = 'decorate';
    stopCamera();
    render();
    refreshDecorPreview();
  }

  // Changes the look; the preview redraws (after `delay` ms, for typing).
  function setLook(patch, delay = 0) {
    Object.assign(state.look, patch);
    if ('frame' in patch) save(`frame:${theme.id}`, patch.frame);
    if ('showDate' in patch) save('showDate', patch.showDate);
    render();
    clearTimeout(lookTimer);
    lookTimer = setTimeout(refreshDecorPreview, delay);
  }

  async function refreshDecorPreview() {
    if (state.phase !== 'decorate') return;
    const mine = ++previewJob;
    const filter = state.filter;
    const lut = await lutOf(filter);
    if (mine !== previewJob) return;
    const canvas = await composeStrip({ shots: state.shots, layoutId: state.layout, renderer: offline, filter, lut, theme, decor,
      look: state.look, scale: PREVIEW_SCALE, withStickers: false });
    if (mine !== previewJob || !alive) return;
    decorPreview.width = canvas.width;
    decorPreview.height = canvas.height;
    decorPreview.getContext('2d').drawImage(canvas, 0, 0);
    decorPrint.style.setProperty('--ratio', `${canvas.width} / ${canvas.height}`);
    decorPrint.dataset.layout = state.layout;
    drawStickers();
  }

  function addSticker(d) {
    const def = LAYOUTS[state.layout];
    const aspect = d.aspect ?? 1;
    const w = Math.min(0.6, (360 * Math.sqrt(aspect)) / def.width);
    const n = state.look.stickers.length;
    const st = { key: ++stickerKey, id: d.id, x: 0.5 + ((n % 3) - 1) * 0.12, y: 0.35 + ((n * 0.11) % 0.4), w, rot: (n % 2 ? 1 : -1) * 0.12 };
    state.look.stickers.push(st);
    play('sticker');
    selectSticker(st.key);
    drawStickers();
    stickerLayer.querySelector(`[data-key="${st.key}"]`)?.focus({ preventScroll: true });
    // on phones the picker sits below the print: bring the print back into view to place the sticker
    const r = decorPrint.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) decorPrint.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function selectSticker(key) {
    selectedKey = key;
    for (const el of stickerLayer.children) el.classList.toggle('selected', Number(el.dataset.key) === key);
  }

  function removeSticker(key) {
    state.look.stickers = state.look.stickers.filter((s) => s.key !== key);
    if (selectedKey === key) selectedKey = null;
    drawStickers();
  }

  const placeSticker = (el, st) => {
    el.style.left = `${st.x * 100}%`;
    el.style.top = `${st.y * 100}%`;
    el.style.width = `${st.w * 100}%`;
    el.style.transform = `translate(-50%, -50%) rotate(${st.rot}rad)`;
  };

  // Each sticker is a focusable button over the print: drag to move; the corner handle resizes and turns it;
  // keys: arrows move (Shift: further), + / - resize, [ / ] turn, Delete removes.
  function drawStickers() {
    const keep = new Map([...stickerLayer.children].map((el) => [Number(el.dataset.key), el]));
    for (const st of state.look.stickers) {
      let el = keep.get(st.key);
      keep.delete(st.key);
      if (!el) {
        const d = decor.stickers.find((x) => x.id === st.id);
        if (!d) continue;
        const handle = h('span.sticker-handle', { 'aria-hidden': 'true' });
        const remove = h('span.sticker-remove', { 'aria-hidden': 'true', onpointerdown: (e) => { e.stopPropagation(); removeSticker(st.key); } }, '×');
        el = h('button.sticker', { type: 'button', dataset: { key: String(st.key) }, 'aria-label': `${d.name} sticker. Arrow keys move it, plus and minus resize, brackets turn, Delete removes.` },
          h('img', { src: stickerImage(d, 240), alt: '', draggable: 'false' }), handle, remove);
        el.addEventListener('pointerdown', (e) => startDrag(e, st, e.target === handle ? 'transform' : 'move'));
        el.addEventListener('focus', () => selectSticker(st.key));
        el.addEventListener('keydown', (e) => stickerKey_(e, st));
        el.addEventListener('wheel', (e) => { e.preventDefault(); st.w = clampW(st.w * Math.exp(-e.deltaY * 0.0015)); placeSticker(el, st); }, { passive: false });
        stickerLayer.append(el);
      }
      placeSticker(el, st);
      el.classList.toggle('selected', st.key === selectedKey);
    }
    for (const el of keep.values()) el.remove();
  }

  const clampW = (w) => Math.min(0.9, Math.max(0.05, w));
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  function startDrag(e, st, mode) {
    e.preventDefault();
    e.stopPropagation();
    selectSticker(st.key);
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const box = stickerLayer.getBoundingClientRect();
    const cx = box.left + st.x * box.width, cy = box.top + st.y * box.height;
    const start = { x: e.clientX, y: e.clientY, sx: st.x, sy: st.y, w: st.w, rot: st.rot,
      d: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, a: Math.atan2(e.clientY - cy, e.clientX - cx) };
    const move = (ev) => {
      if (mode === 'move') {
        st.x = clamp01(start.sx + (ev.clientX - start.x) / box.width);
        st.y = clamp01(start.sy + (ev.clientY - start.y) / box.height);
      } else {
        st.w = clampW(start.w * (Math.hypot(ev.clientX - cx, ev.clientY - cy) / start.d));
        st.rot = start.rot + Math.atan2(ev.clientY - cy, ev.clientX - cx) - start.a;
      }
      placeSticker(el, st);
    };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  function stickerKey_(e, st) {
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) { st.x = clamp01(st.x + moves[e.key][0]); st.y = clamp01(st.y + moves[e.key][1] * (decorPreview.width / decorPreview.height)); }
    else if (e.key === '+' || e.key === '=') st.w = clampW(st.w * 1.08);
    else if (e.key === '-' || e.key === '_') st.w = clampW(st.w / 1.08);
    else if (e.key === ']') st.rot += 0.09;
    else if (e.key === '[') st.rot -= 0.09;
    else if (e.key === 'Delete' || e.key === 'Backspace') { removeSticker(st.key); return e.preventDefault(); }
    else return;
    e.preventDefault();
    placeSticker(e.currentTarget, st);
  }

  // ---- Render -----------------------------------------------------------
  function render() {
    const def = LAYOUTS[state.layout];
    const taken = state.shots.filter(Boolean).length;
    root.dataset.phase = state.phase;
    booth.hidden = state.phase === 'result' || state.phase === 'decorate';
    decorate.hidden = state.phase !== 'decorate';
    result.hidden = state.phase !== 'result';
    frameButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === state.look.frame)));
    dateButton.setAttribute('aria-pressed', String(state.look.showDate));
    printButton.disabled = state.running;
    printButton.querySelector('.shutter-label').textContent = state.running && state.phase === 'decorate' ? 'Printing…' : 'Print strip';
    viewfinder.style.setProperty('--aspect', def.aspect);
    contact.dataset.layout = state.layout;
    contact.style.setProperty('--aspect', def.aspect);

    layoutButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === state.layout)));
    timerButtons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.value) === state.timer)));
    filterButtons.forEach(({ button, filter }) => button.setAttribute('aria-pressed', String(filter.id === state.filter.id)));
    contactItems.forEach(({ button }, i) => {
      button.disabled = !state.shots[i] || state.running;
      button.setAttribute('aria-pressed', String(state.selected === i));
      button.setAttribute('aria-label', state.shots[i] ? `Photo ${i + 1}. Tap to retake.` : `Photo ${i + 1}, not taken yet`);
    });
    layoutButtons.forEach((b) => { b.disabled = state.running; });
    flip.disabled = state.running;
    startOver.hidden = taken === 0;
    startOver.disabled = state.running;

    let label;
    if (state.running) label = 'Stop';
    else if (state.selected !== null) label = `Retake photo ${state.selected + 1}`;
    else if (state.phase === 'review') label = 'Decorate';
    else label = taken === 0 ? 'Take 4 photos' : `Take the last ${SHOTS - taken}`;
    shutter.querySelector('.shutter-label').textContent = label;
    shutter.dataset.mode = state.phase === 'review' && state.selected === null ? 'print' : 'shoot';
    shutter.disabled = !cameraReady() && !(state.phase === 'review' && state.selected === null);

    const current = state.running ? state.shots.findIndex((s) => !s) : -1;
    if (state.selected !== null) caption.textContent = `Fig. ${state.selected + 1}. Tap the button to retake this photo, or tap it again to keep it.`;
    else if (state.running && current !== -1) caption.textContent = `Fig. ${current + 1} of ${SHOTS}. Look at the camera.`;
    else if (state.phase === 'review') caption.textContent = `${def.name}, ${state.filter.name}. Tap a photo to retake it.`;
    else caption.textContent = `${def.name}, ${state.filter.name}.`;
  }

  // ---- Start ------------------------------------------------------------
  await applyFilter(preview, state.filter);
  render();
  refreshContactThumbs();
  startCamera();
  frame = requestAnimationFrame(loop);

  const onVisibility = () => {
    if (document.hidden) { abortBurst = true; stopCamera(); }
    else if (state.phase === 'shoot' || state.phase === 'review') startCamera();
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    alive = false;
    abortBurst = true;
    dropToggle(sound);
    cancelAnimationFrame(frame);
    clearTimeout(thumbTimer);
    clearTimeout(lookTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    stopCamera();
    if (state.result) URL.revokeObjectURL(state.result.url);
    preview.dispose();
    offline.dispose();
  };
}
