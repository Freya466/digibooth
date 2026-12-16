// The booth: live filtered preview, countdown, burst of four, retake any shot,
// change filter or layout afterwards, then print and save the strip.
//
// Phases: 'shoot' (taking photos) → 'review' (all four taken; retake, tweak)
//         → 'result' (printed strip, save / share).

import { h } from '../ui.js';
import { currentTheme } from '../themes.js';
import { load, save } from '../store.js';
import { play } from '../sound.js';
import { FilterRenderer, coverCrop } from '../filters/engine.js';
import { filtersFor, lutFor } from '../filters/registry.js';
import { LAYOUTS, composeStrip, toBlob } from '../strip.js';
import { saveImage, canShareImage, stripFilename } from '../save.js';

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
  const filters = await filtersFor(theme);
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
  const result = h('div.result', { hidden: true },
    h('div.result-print', resultImg),
    h('div.result-actions',
      saveButton,
      saveNote,
      h('button.text-button', { type: 'button', onclick: backToEdit }, 'Edit photos'),
      h('button.text-button', { type: 'button', onclick: () => { resetShots(); backToEdit(); } }, 'New strip')));

  const flash = h('div.flash', { 'aria-hidden': 'true' });

  root.append(
    h('header.topbar',
      h('button.back', { type: 'button', onclick: () => ctx.go('landing'), 'aria-label': 'Back to the booth' }, '‹ Booth'),
      h('h1.wordmark', 'Digibooth')),
    booth,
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
    if (state.phase === 'review' && state.selected === null) return printStrip();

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
        shots: state.shots, layoutId: state.layout, renderer: offline, filter, lut: await lutOf(filter), theme,
      });
      const blob = await toBlob(canvas);
      if (state.result) URL.revokeObjectURL(state.result.url);
      state.result = { blob, url: URL.createObjectURL(blob) };
      resultImg.src = state.result.url;
      resultImg.dataset.layout = state.layout;
      saveButton.querySelector('.shutter-label').textContent = canShareImage(blob) ? 'Save to Photos' : 'Download';
      saveNote.textContent = '';
      state.phase = 'result';
      stopCamera();
      play('print');
    } catch (err) {
      console.error(err);
      caption.textContent = 'The strip could not be printed. Tap Print strip to try again.';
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
  }

  function backToEdit() {
    state.phase = state.shots.every(Boolean) ? 'review' : 'shoot';
    render();
    startCamera();
  }

  // ---- Render -----------------------------------------------------------
  function render() {
    const def = LAYOUTS[state.layout];
    const taken = state.shots.filter(Boolean).length;
    root.dataset.phase = state.phase;
    booth.hidden = state.phase === 'result';
    result.hidden = state.phase !== 'result';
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
    if (state.running) label = state.phase === 'review' && state.selected === null ? 'Printing…' : 'Stop';
    else if (state.selected !== null) label = `Retake photo ${state.selected + 1}`;
    else if (state.phase === 'review') label = 'Print strip';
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
    else if (state.phase !== 'result') startCamera();
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    alive = false;
    abortBurst = true;
    cancelAnimationFrame(frame);
    clearTimeout(thumbTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    stopCamera();
    if (state.result) URL.revokeObjectURL(state.result.url);
    preview.dispose();
    offline.dispose();
  };
}
