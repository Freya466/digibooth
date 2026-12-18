// The collage editor: one page (9:16 or 4:5) made of a background, holders (cameras, phones, polaroids, pockets…)
// filled with photos from the gallery's strips, and stickers. Everything is a starting point: move, resize, turn,
// stack, remove. The page is kept on this device (js/gallery-store.js) and saved to Photos as a JPEG.
// Route: #/collage?id=<page id>. Pages are made in the gallery's Collages tab.

import { h } from '../ui.js';
import { currentTheme, getTheme } from '../themes.js';
import { play, soundToggle } from '../sound.js';
import { saveImage, canShareImage } from '../save.js';
import { getCollage, putCollage, listStrips, getStrip } from '../gallery-store.js';
import {
  SIZES, loadPageKit, findPiece, aspectOf, renderPage, piecePreview, loadMedia, exportPage, pageThumb, resizePage, fillSource,
} from '../collage/render.js';

const HISTORY = 60;
const pageId = () => new URLSearchParams(location.hash.split('?')[1] ?? '').get('id');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const collageFilename = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `digibooth-collage-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.jpg`;
};

export async function mount(root, ctx) {
  const stored = pageId() && (await getCollage(pageId()));
  if (!stored) {
    root.append(h('main.collage-missing', h('p', 'This collage is not on this device any more.'),
      h('button.shutter', { type: 'button', onclick: () => { location.hash = '#/gallery?tab=collages'; } }, h('span.shutter-label', 'Back to collages'))));
    return;
  }
  // The drawers offer the booth you are in (owner's decision): a page made in another booth can take this booth's
  // pieces too. Pieces already on the page keep drawing from their own booth's kit.
  const theme = currentTheme();
  const kit = await loadPageKit(stored, theme, getTheme);
  const media = await loadMedia(stored, getStrip);

  let page = { id: stored.id, theme: stored.theme, size: stored.size, background: stored.background, backgroundTheme: stored.backgroundTheme, items: stored.items, created: stored.created };
  let selected = null;            // item key
  let past = [], future = [];
  let alive = true;
  let nextKey = page.items.reduce((n, it) => Math.max(n, Number(String(it.key).replace(/\D/g, '')) + 1 || n), 0);

  // ---- layout ------------------------------------------------------------------------------------------------------
  const canvas = h('canvas.collage-canvas', { 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  const handles = h('div.collage-selection', { hidden: true },
    h('button.collage-remove', { type: 'button', 'aria-label': 'Remove', onclick: () => removeSelected() }, '×'),
    h('span.collage-handle', { 'aria-hidden': 'true', onpointerdown: startTurn }));
  const stage = h('div.collage-stage', {
    tabindex: '0', role: 'application',
    'aria-label': 'Collage page. Tap a piece to choose it, drag to move it. Arrow keys move, + and − resize, [ and ] turn, Delete removes.',
    onpointerdown: startMove, onkeydown: onKey, onwheel: onWheel,
  }, canvas, handles);

  const undoButton = h('button.text-button', { type: 'button', onclick: undo, disabled: true }, 'Undo');
  const redoButton = h('button.text-button', { type: 'button', onclick: redo, disabled: true }, 'Redo');
  const sizeButtons = Object.values(SIZES).map((s) => h('button.choice', {
    type: 'button', 'aria-pressed': String(s.id === page.size), dataset: { size: s.id }, onclick: () => setSize(s.id),
  }, s.name));

  const photoButton = h('button.choice', { type: 'button', onclick: () => choosePhoto(selectedItem()) }, 'Photo');
  const textButton = h('button.choice', { type: 'button', onclick: () => editText(selectedItem()) }, 'Edit text');
  const tools = h('div.collage-tools', { role: 'toolbar', 'aria-label': 'Selected piece' },
    photoButton, textButton,
    h('button.choice', { type: 'button', onclick: () => restack(1) }, 'Forward'),
    h('button.choice', { type: 'button', onclick: () => restack(-1) }, 'Back'),
    h('button.choice', { type: 'button', onclick: () => duplicate() }, 'Copy'),
    h('button.choice.collage-delete', { type: 'button', onclick: () => removeSelected() }, 'Delete'));
  const sizes = h('div.collage-sizes', { role: 'group', 'aria-label': 'Page size' }, ...sizeButtons);

  const tabs = [['background', 'Backgrounds'], ['holder', 'Holders'], ['sticker', 'Stickers'], ['text', 'Text']];
  let tab = 'holder';
  const tabButtons = tabs.map(([id, label]) => h('button.collage-tab', {
    type: 'button', role: 'tab', 'aria-selected': String(id === tab), dataset: { tab: id }, onclick: () => showTab(id),
  }, label));
  const tray = h('div.collage-tray', { role: 'tabpanel' });

  const saveLabel = h('span.shutter-label', 'Save to Photos');
  const saveButton = h('button.shutter.collage-save', { type: 'button', onclick: onSave }, saveLabel);
  const note = h('p.collage-note', { role: 'status' });

  const editor = h('main.collage-editor', { dataset: { theme: theme.id } },
    h('div.collage-work', stage, h('div.collage-bar', sizes, tools)),
    h('aside.collage-drawer', h('div.collage-tabs', { role: 'tablist' }, ...tabButtons), tray,
      h('div.collage-finish', saveButton, note)));

  root.append(
    h('header.topbar',
      h('button.back', { type: 'button', onclick: leave, 'aria-label': 'Back to the gallery' }, '‹ Gallery'),
      h('div.collage-history', undoButton, redoButton),
      soundToggle()),
    editor, pickerDialog(), textDialog());

  // ---- drawing -----------------------------------------------------------------------------------------------------
  const S = () => SIZES[page.size] ?? SIZES['9:16'];
  let view = { w: 1, h: 1, k: 1 };   // canvas size in CSS px, and CSS px per page unit
  let frame = 0;

  function fit() {
    const box = stage.getBoundingClientRect();
    const { width: W, height: H } = S();
    const k = Math.min(box.width / W, box.height / H);
    view = { w: Math.round(W * k), h: Math.round(H * k), k };
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(view.w * dpr); canvas.height = Math.round(view.h * dpr);
    canvas.style.width = `${view.w}px`; canvas.style.height = `${view.h}px`;
    draw();
  }
  function draw() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!alive) return;
      const { width: W, height: H } = S();
      g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
      renderPage(g, page, W, H, kit, media, { editing: true });
      placeHandles();
    });
  }
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(stage);

  // canvas position inside the stage (it is centred)
  const origin = () => {
    const sb = stage.getBoundingClientRect(), cb = canvas.getBoundingClientRect();
    return { x: cb.left - sb.left, y: cb.top - sb.top, left: cb.left, top: cb.top };
  };
  const selectedItem = () => page.items.find((i) => i.key === selected) ?? null;

  function placeHandles() {
    const it = selectedItem();
    handles.hidden = !it;
    tools.hidden = !it;
    sizes.hidden = !!it;
    if (!it) return;
    const { width: W, height: H } = S();
    const o = origin();
    const w = it.w * W * view.k, hh = w / aspectOf(kit, it);
    Object.assign(handles.style, {
      left: `${o.x + it.x * W * view.k}px`, top: `${o.y + it.y * H * view.k}px`,
      width: `${w}px`, height: `${hh}px`, transform: `translate(-50%, -50%) rotate(${it.rot ?? 0}rad)`,
    });
    photoButton.hidden = it.kind !== 'holder';
    textButton.hidden = it.kind !== 'text';
  }

  // ---- history and saving --------------------------------------------------------------------------------------------
  const snapshot = () => JSON.stringify({ size: page.size, background: page.background, backgroundTheme: page.backgroundTheme, items: page.items });
  function remember() {
    past.push(snapshot());
    if (past.length > HISTORY) past.shift();
    future = [];
    syncHistory();
  }
  function restore(json) {
    page.backgroundTheme = undefined;   // older snapshots may not carry it
    Object.assign(page, JSON.parse(json));
    if (!selectedItem()) selected = null;
    sizeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === page.size)));
    fit(); changed(false);
  }
  function undo() { if (past.length) { future.push(snapshot()); restore(past.pop()); syncHistory(); } }
  function redo() { if (future.length) { past.push(snapshot()); restore(future.pop()); syncHistory(); } }
  function syncHistory() { undoButton.disabled = !past.length; redoButton.disabled = !future.length; }

  let saveTimer = 0, saving = Promise.resolve();
  function changed(redraw = true) {
    if (redraw) draw();
    note.textContent = '';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 700);
  }
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const copy = structuredClone(page);
    saving = saving.then(async () => {
      const thumb = await pageThumb(copy, kit, media).catch(() => null);
      await putCollage({ ...copy, thumb });
      // have the full-size picture ready, so Save to Photos can open the share sheet straight from the tap
      if (alive && snapshot() === JSON.stringify({ size: copy.size, background: copy.background, backgroundTheme: copy.backgroundTheme, items: copy.items })) await prepare().catch(() => {});
    });
    return saving;
  }

  // ---- pointer: move, resize and turn ----------------------------------------------------------------------------------
  function hit(clientX, clientY) {
    const o = origin(), { width: W, height: H } = S();
    const px = (clientX - o.left) / view.k, py = (clientY - o.top) / view.k;
    for (let i = page.items.length - 1; i >= 0; i--) {
      const it = page.items[i];
      const w = it.w * W, hh = w / aspectOf(kit, it);
      const dx = px - it.x * W, dy = py - it.y * H, c = Math.cos(-(it.rot ?? 0)), s = Math.sin(-(it.rot ?? 0));
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      if (Math.abs(lx) <= w / 2 && Math.abs(ly) <= hh / 2) return it;
    }
    return null;
  }

  let gesture = null;
  function startMove(e) {
    if (e.target.closest('.collage-remove, .collage-handle')) return;
    if (e.button !== undefined && e.button !== 0) return;
    const it = hit(e.clientX, e.clientY);
    const wasSelected = it && it.key === selected;
    selected = it?.key ?? null;
    draw();
    if (!it) return;
    e.preventDefault();
    stage.focus({ preventScroll: true });
    gesture = { kind: 'move', id: e.pointerId, x: e.clientX, y: e.clientY, ix: it.x, iy: it.y, before: snapshot(), moved: false, wasSelected };
    stage.setPointerCapture(e.pointerId);
    stage.addEventListener('pointermove', onDrag);
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }
  function startTurn(e) {
    const it = selectedItem();
    if (!it) return;
    e.preventDefault(); e.stopPropagation();
    const o = origin(), { width: W, height: H } = S();
    const cx = o.left + it.x * W * view.k, cy = o.top + it.y * H * view.k;
    gesture = {
      kind: 'turn', id: e.pointerId, cx, cy, w: it.w, rot: it.rot ?? 0, before: snapshot(), moved: false,
      dist: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, angle: Math.atan2(e.clientY - cy, e.clientX - cx),
    };
    stage.setPointerCapture(e.pointerId);
    stage.addEventListener('pointermove', onDrag);
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }
  function onDrag(e) {
    const it = selectedItem();
    if (!gesture || e.pointerId !== gesture.id || !it) return;
    const { width: W, height: H } = S();
    if (gesture.kind === 'move') {
      const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
      if (!gesture.moved && Math.hypot(dx, dy) < 4) return;
      gesture.moved = true;
      it.x = clamp(gesture.ix + dx / (W * view.k), -0.1, 1.1);
      it.y = clamp(gesture.iy + dy / (H * view.k), -0.1, 1.1);
    } else {
      gesture.moved = true;
      const d = Math.hypot(e.clientX - gesture.cx, e.clientY - gesture.cy);
      it.w = clamp(gesture.w * (d / gesture.dist), 0.06, 1.6);
      let rot = gesture.rot + Math.atan2(e.clientY - gesture.cy, e.clientX - gesture.cx) - gesture.angle;
      // a gentle snap to straight
      const snap = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
      if (Math.abs(rot - snap) < 0.05) rot = snap;
      it.rot = rot;
    }
    draw();
  }
  function endDrag(e) {
    if (!gesture || e.pointerId !== gesture.id) return;
    stage.removeEventListener('pointermove', onDrag);
    stage.removeEventListener('pointerup', endDrag);
    stage.removeEventListener('pointercancel', endDrag);
    const done = gesture;
    gesture = null;
    if (done.moved) {
      past.push(done.before); if (past.length > HISTORY) past.shift(); future = []; syncHistory();
      changed();
    } else if (done.kind === 'move' && e.type === 'pointerup') {
      // a tap on an empty holder (or a second tap on a holder) asks for a photo
      const it = selectedItem();
      if (it?.kind === 'holder' && (!it.fill || done.wasSelected)) choosePhoto(it);
      else if (it?.kind === 'text' && done.wasSelected) editText(it);
    }
  }

  function onWheel(e) {
    const it = selectedItem();
    if (!it) return;
    e.preventDefault();
    if (!wheelTimer) remember();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelTimer = 0; changed(false); }, 300);
    it.w = clamp(it.w * (e.deltaY < 0 ? 1.06 : 1 / 1.06), 0.06, 1.6);
    draw();
  }
  let wheelTimer = 0;

  function onKey(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    const it = selectedItem();
    if (!it) {
      if (e.key === 'Enter' && page.items.length) { selected = page.items[page.items.length - 1].key; draw(); e.preventDefault(); }
      return;
    }
    const step = e.shiftKey ? 0.05 : 0.01;
    const act = {
      ArrowLeft: () => { it.x -= step; }, ArrowRight: () => { it.x += step; },
      ArrowUp: () => { it.y -= step * 0.6; }, ArrowDown: () => { it.y += step * 0.6; },
      '+': () => { it.w = clamp(it.w * 1.08, 0.06, 1.6); }, '=': () => { it.w = clamp(it.w * 1.08, 0.06, 1.6); },
      '-': () => { it.w = clamp(it.w / 1.08, 0.06, 1.6); },
      '[': () => { it.rot = (it.rot ?? 0) - Math.PI / 36; }, ']': () => { it.rot = (it.rot ?? 0) + Math.PI / 36; },
    }[e.key];
    if (act) { e.preventDefault(); remember(); act(); changed(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelected(); return; }
    if (e.key === 'Escape') { selected = null; draw(); return; }
    if (e.key === 'Enter' && it.kind === 'holder') { e.preventDefault(); choosePhoto(it); return; }
    if (e.key === 'Enter' && it.kind === 'text') { e.preventDefault(); editText(it); return; }
    if (e.key === 'n' || e.key === 'p') {   // next / previous piece
      const i = page.items.indexOf(it), n = page.items.length;
      selected = page.items[(i + (e.key === 'n' ? 1 : n - 1)) % n].key; draw();
    }
  }

  // ---- actions -----------------------------------------------------------------------------------------------------------
  function add(kind, piece) {
    remember();
    const { width: W, height: H } = S();
    const aspect = piece.aspect ?? 1;
    // a sensible first size: holders about half the page, stickers smaller; never taller than 60% of the page
    let w = kind === 'holder' ? (aspect < 0.5 ? 0.28 : 0.5) : kind === 'text' ? 0.5 : 0.26;
    if ((w * W) / aspect > H * 0.6) w = (H * 0.6 * aspect) / W;
    const jitter = (page.items.length % 5) * 0.03 - 0.06;
    const it = { key: `i${nextKey++}`, kind, id: piece.id, theme: theme.id, x: 0.5 + jitter, y: 0.45 + jitter, w, rot: kind === 'sticker' ? (Math.random() - 0.5) * 0.3 : 0, fill: null };
    if (kind === 'text') { it.text = piece.sample; it.rot = (Math.random() - 0.5) * 0.12; }
    page.items.push(it);
    selected = it.key;
    if (kind === 'sticker') play('sticker');
    changed();
    if (kind !== 'sticker' && innerWidth < 720) stage.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    if (kind === 'text') editText(it, true);
  }
  function setBackground(id) {
    if (page.background === id && (page.backgroundTheme ?? page.theme) === theme.id) return;
    remember();
    page.background = id;
    page.backgroundTheme = theme.id;
    tray.querySelectorAll('[data-piece]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.piece === id)));
    changed();
  }
  function removeSelected() {
    const it = selectedItem();
    if (!it) return;
    remember();
    page.items = page.items.filter((i) => i !== it);
    selected = null;
    changed();
    stage.focus({ preventScroll: true });
  }
  function restack(d) {
    const it = selectedItem();
    if (!it) return;
    const i = page.items.indexOf(it), j = clamp(i + d, 0, page.items.length - 1);
    if (i === j) return;
    remember();
    page.items.splice(i, 1); page.items.splice(j, 0, it);
    changed();
  }
  function duplicate() {
    const it = selectedItem();
    if (!it) return;
    remember();
    const copy = { ...structuredClone(it), key: `i${nextKey++}`, x: it.x + 0.04, y: it.y + 0.03 };
    page.items.splice(page.items.indexOf(it) + 1, 0, copy);
    selected = copy.key;
    changed();
  }
  function setSize(size) {
    if (size === page.size) return;
    remember();
    page = { ...resizePage(page, size), id: page.id, created: page.created };
    sizeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === size)));
    fit(); changed(false);
  }

  function showTab(id) {
    tab = id;
    tabButtons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
    const pieces = { background: kit.backgrounds, holder: kit.holders, sticker: kit.stickers, text: kit.textStyles }[id];
    tray.dataset.kind = id;
    tray.replaceChildren(...pieces.map((p) => h('button.collage-piece', {
      type: 'button', title: p.name, 'aria-label': id === 'background' ? `Background: ${p.name}` : id === 'text' ? `Add text: ${p.name}` : `Add ${p.name}`,
      dataset: { piece: p.id }, 'aria-pressed': id === 'background' ? String(p.id === page.background && (page.backgroundTheme ?? page.theme) === theme.id) : null,
      onclick: () => (id === 'background' ? setBackground(p.id) : add(id, p)),
    }, h('img', { src: piecePreview(kit, id, p, id === 'background' ? 140 : 110), alt: '' }), h('span', p.name))));
  }

  // ---- writing text ----------------------------------------------------------------------------------------------------
  let textFor = null;
  function textDialog() {
    const field = h('textarea.collage-text-field', {
      rows: 3, maxlength: 120, 'aria-label': 'Your text', spellcheck: 'true',
      oninput: () => { const it = page.items.find((i) => i.key === textFor); if (it) { it.text = field.value; draw(); } },
    });
    const styles = h('div.collage-text-styles', { role: 'radiogroup', 'aria-label': 'Text style' });
    const close = () => field.closest('dialog').close();
    return h('dialog.collage-picker.collage-text', {
      'aria-labelledby': 'collage-text-title',
      onclick: (e) => { if (e.target === e.currentTarget) close(); },
      onclose: () => {
        const it = page.items.find((i) => i.key === textFor);
        textFor = null;
        if (!it) return;
        if (!String(it.text ?? '').trim()) { page.items = page.items.filter((i) => i !== it); selected = null; }
        changed();
        stage.focus({ preventScroll: true });
      },
    },
    h('div.collage-picker-head', h('h2', { id: 'collage-text-title' }, 'Your text'),
      h('button.viewer-close', { type: 'button', 'aria-label': 'Close', onclick: close }, '×')),
    field, styles,
    h('button.shutter', { type: 'button', onclick: close }, h('span.shutter-label', 'Done')));
  }
  function editText(it, isNew = false) {
    if (!it || it.kind !== 'text') return;
    const dialog = root.querySelector('.collage-text');
    const field = dialog.querySelector('textarea'), styles = dialog.querySelector('.collage-text-styles');
    if (!isNew) remember();
    textFor = it.key;
    field.value = it.text ?? '';
    styles.replaceChildren(...kit.textStyles.map((st) => h('button.collage-text-style', {
      type: 'button', role: 'radio', 'aria-checked': String(st.id === it.id && (it.theme ?? page.theme) === theme.id), title: st.name, 'aria-label': st.name,
      onclick: (e) => {
        it.id = st.id;
        it.theme = theme.id;
        styles.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b === e.currentTarget)));
        draw();
      },
    }, h('img', { src: piecePreview(kit, 'text', st, 60), alt: '' }))));
    if (!dialog.open) dialog.showModal();
    field.focus();
    if (isNew) field.select();
  }

  // ---- choosing a photo for a holder ------------------------------------------------------------------------------------
  let pickFor = null;
  function pickerDialog() {
    return h('dialog.collage-picker', { 'aria-labelledby': 'collage-picker-title', onclick: (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); } },
      h('div.collage-picker-head', h('h2', { id: 'collage-picker-title' }, 'Choose a photo'),
        h('button.viewer-close', { type: 'button', 'aria-label': 'Close', onclick: (e) => e.target.closest('dialog').close() }, '×')),
      h('div.collage-picker-body'));
  }
  async function choosePhoto(it) {
    if (!it || it.kind !== 'holder') return;
    const piece = findPiece(kit, it);
    pickFor = it.key;
    const dialog = root.querySelector('.collage-picker');
    const body = dialog.querySelector('.collage-picker-body');
    const title = dialog.querySelector('h2');
    const strips = (await listStrips()) ?? [];
    const thumbs = [];
    const thumb = (blob) => { const u = URL.createObjectURL(blob); thumbs.push(u); return u; };
    dialog.addEventListener('close', () => thumbs.forEach((u) => URL.revokeObjectURL(u)), { once: true });
    const wholeStrip = piece?.accepts === 'strip';
    title.textContent = wholeStrip ? 'Choose a strip' : 'Choose a strip, then a photo';
    if (!strips.length) {
      body.replaceChildren(h('p.collage-picker-empty', 'No strips in your gallery yet. Print a strip in the booth and it will be here.'),
        h('button.shutter', { type: 'button', onclick: () => ctx.go('camera') }, h('span.shutter-label', 'Take photos')));
    } else {
      body.replaceChildren(h('ul.collage-picker-strips', { role: 'list' }, ...strips.map((s) => h('li',
        h('button.collage-picker-strip', { type: 'button', dataset: { layout: s.layout }, 'aria-label': `Strip from ${new Date(s.created).toLocaleDateString()}`, onclick: () => pickStrip(s) },
          h('img', { src: thumb(s.thumb), alt: '' }))))));
    }
    if (!dialog.open) dialog.showModal();

    async function pickStrip(s) {
      const rec = await getStrip(s.id);
      if (!rec || !alive) return;
      if (!media.has(s.id)) media.set(s.id, { bitmap: await createImageBitmap(rec.blob), layout: rec.layout });
      if (wholeStrip) { fill(s.id, null); return; }
      // the four photos of the strip, cut out
      const m = media.get(s.id);
      const photos = [0, 1, 2, 3].map((i) => {
        const src = fillSource(m.bitmap, m.layout, i);
        const c = document.createElement('canvas');
        c.height = 140; c.width = Math.round((140 * src.w) / src.h);
        c.getContext('2d').drawImage(m.bitmap, src.x, src.y, src.w, src.h, 0, 0, c.width, c.height);
        return h('li', h('button.collage-picker-photo', { type: 'button', 'aria-label': `Photo ${i + 1}`, onclick: () => fill(s.id, i) },
          h('img', { src: c.toDataURL('image/jpeg', 0.85), alt: '' })));
      });
      title.textContent = 'Choose a photo';
      body.replaceChildren(
        h('ul.collage-picker-photos', { role: 'list' }, ...photos),
        h('button.text-button', { type: 'button', onclick: () => choosePhoto(it) }, '‹ Other strips'));
    }
    function fill(stripId, photo) {
      const target = page.items.find((i) => i.key === pickFor);
      dialog.close();
      if (!target) return;
      remember();
      target.fill = { stripId, photo };
      changed();
    }
  }

  // ---- save to Photos ---------------------------------------------------------------------------------------------------
  let exported = null;   // { json, blob }: a share needs the blob ready inside the tap
  async function prepare() {
    const json = snapshot();
    if (exported?.json !== json) exported = { json, blob: await exportPage(page, kit, media) };
    return exported.blob;
  }
  async function onSave() {
    selected = null; draw();
    let blob = exported?.json === snapshot() ? exported.blob : null;
    if (!blob) {
      saveButton.disabled = true;
      note.textContent = 'Preparing your collage…';
      blob = await prepare().catch(() => null);
      saveButton.disabled = false;
      if (!blob) { note.textContent = 'The collage could not be made. Please try again.'; return; }
      // iPhone needs a fresh tap for the share sheet
      if (canShareImage(blob)) { note.textContent = 'Ready. Tap Save to Photos again.'; saveLabel.textContent = 'Save to Photos'; return; }
    }
    const outcome = await saveImage(blob, collageFilename());
    note.textContent = { shared: 'Saved.', downloaded: 'Downloaded to your device.', cancelled: '' }[outcome];
    if (outcome !== 'cancelled') play('save');
  }
  saveLabel.textContent = canShareImage(new Blob([], { type: 'image/jpeg' })) ? 'Save to Photos' : 'Download';

  async function leave() {
    if (saveTimer) await persist();
    location.hash = '#/gallery?tab=collages';
  }

  showTab(tab);
  fit();
  if (!page.items.length) note.textContent = 'Add holders and stickers from the drawer.';

  return () => {
    const pending = saveTimer ? persist() : saving;
    alive = false;
    resizeObserver.disconnect();
    cancelAnimationFrame(frame);
    root.querySelectorAll('dialog[open]').forEach((d) => d.close());
    pending.finally(() => media.forEach((m) => m.bitmap.close?.()));
  };
}
