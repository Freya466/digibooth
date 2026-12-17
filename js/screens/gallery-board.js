// The gallery's Board: every strip and collage page of this device, arranged by hand on the booth's surface (a gallery
// wall, a scrapbook page, a corkboard; see js/board.js), plus decoration stickers from the booth's collage kit. One
// board per booth. Prints not on the board wait in the "Printed" pile above it (every new print lands there).
// Outside Arrange: tap a print to open it, drag a print to move it (nothing else). In Arrange: drag prints from the
// pile onto the board ("Put them all up" places every one), select to turn, resize, bring to front or send back to
// the pile, "Clear board" sends every print back, and "Stickers" adds decorations, which only move in Arrange.
// The whole board can be saved to Photos as one picture. Positions are kept on this device (gallery-store boards).

import { h } from '../ui.js';
import { play } from '../sound.js';
import { saveImage, canShareImage } from '../save.js';
import { getBoard, putBoard } from '../gallery-store.js';
import { paintTexture } from '../decor.js';
import { UNIT, defaultWidth, boardHeight, freeSpot, padOf, paintSurface, paintPieces } from '../board.js';
import { SIZES, loadKit } from '../collage/render.js';
import { drawSticker } from '../decor.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAX_PIXELS = 12e6;   // keep the canvas inside what phones allow
const boardFilename = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `digibooth-board-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.jpg`;
};

/**
 * theme: the current theme; open(kind, id): opens a strip or a collage. Returns { el, refresh(strips, collages),
 * destroy() }. strips and collages are the gallery's lists (with thumbnails).
 */
export function createBoard({ theme, open }) {
  const style = theme.gallery?.style ?? 'grid';
  const colors = theme.colors ?? {};
  let board = null;               // { id, pieces: [{ key, x, y, w, rot }] }
  let items = new Map();          // key → { key, kind, id, aspect, image, label }
  let arranging = false;
  let selected = null;
  let alive = true;
  let texture = null;
  let kit = null;                 // the booth's collage kit (its stickers), loaded when the board has or wants one
  const urls = new Set();
  const isSticker = (p) => p.key.startsWith('sticker:');
  const stickerDef = (p) => kit?.stickers.find((d) => d.id === p.sticker) ?? null;

  // ---- layout --------------------------------------------------------------------------------------------------------
  const canvas = h('canvas.board-canvas', { 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  const handle = h('span.board-handle', { 'aria-hidden': 'true', onpointerdown: startTurn });
  const selection = h('div.board-selection', { hidden: true }, handle);
  const stage = h('div.board-stage', {
    tabindex: '0', role: 'application',
    'aria-label': 'Your board. Tap a print to open it, drag to move it. In Arrange: arrow keys move, + and − resize, [ and ] turn, Delete puts a print back on the pile or removes a sticker.',
    onpointerdown: startMove, onkeydown: onKey, onwheel: onWheel,
  }, canvas, selection);

  const arrangeButton = h('button.choice.board-arrange', { type: 'button', 'aria-pressed': 'false', onclick: () => setArranging(!arranging) }, 'Arrange');
  const saveLabel = h('span.shutter-label', 'Save board');
  const saveButton = h('button.shutter.board-save', { type: 'button', onclick: onSave }, saveLabel);
  const note = h('p.board-note', { role: 'status' });
  const frontButton = h('button.choice', { type: 'button', onclick: () => toFront() }, 'To front');
  const backButton = h('button.choice', { type: 'button', onclick: () => toBack() }, 'To back');
  const pileButton = h('button.choice', { type: 'button', onclick: () => toPile() }, 'Back to pile');
  const tools = h('div.board-tools', { role: 'toolbar', 'aria-label': 'Selected piece', hidden: true }, frontButton, backButton, pileButton);
  const stickersButton = h('button.choice.board-stickers', { type: 'button', onclick: openStickers }, 'Stickers');
  const clearButton = h('button.choice.board-clear', { type: 'button', onclick: clearBoard }, 'Clear board');
  const dockPlaceAll = h('button.choice', { type: 'button', onclick: placeEverything, hidden: true }, 'Put them all up');
  const arrangeTools = h('div.board-tools.board-arrange-tools', stickersButton, dockPlaceAll, clearButton);
  // In Arrange the tools live in a dock fixed to the right edge of the screen, so they stay in reach while
  // scrolling down a long board (owner's request). The round button folds the dock away and back.
  const doneButton = h('button.choice.board-done', { type: 'button', onclick: () => setArranging(false) }, 'Done');
  const dockPanel = h('div.board-dock-panel', { id: 'board-dock-panel' }, doneButton, arrangeTools, tools);
  const dockToggle = h('button.board-dock-toggle', {
    type: 'button', 'aria-expanded': 'true', 'aria-controls': 'board-dock-panel', 'aria-label': 'Hide the arrange tools',
    onclick: () => setDockOpen(dock.dataset.open !== 'true'),
  }, h('span.board-dock-icon', { 'aria-hidden': 'true' }));
  const dock = h('aside.board-dock', { 'aria-label': 'Arrange tools', hidden: true, dataset: { open: 'true' } }, dockToggle, dockPanel);
  function setDockOpen(open) {
    dock.dataset.open = String(open);
    dockToggle.setAttribute('aria-expanded', String(open));
    dockToggle.setAttribute('aria-label', open ? 'Hide the arrange tools' : 'Show the arrange tools');
  }

  const pileList = h('ul.board-pile-list', { role: 'list' });
  const pileHint = h('p.board-pile-hint');
  const placeAll = h('button.text-button', { type: 'button', onclick: placeEverything, hidden: true }, 'Put them all up');
  const pile = h('section.board-pile', { 'aria-label': 'Printed', hidden: true },
    h('div.board-pile-head', h('h3', 'Printed'), pileHint, placeAll), pileList);

  const tray = h('div.collage-tray.board-sticker-tray', { dataset: { kind: 'sticker' } });
  const stickerDialog = h('dialog.collage-picker.board-sticker-picker', {
    'aria-labelledby': 'board-stickers-title',
    onclick: (e) => { if (e.target === e.currentTarget) stickerDialog.close(); },
  }, h('div.collage-picker-head', h('h2', { id: 'board-stickers-title' }, 'Stickers'),
    h('button.viewer-close', { type: 'button', 'aria-label': 'Close', onclick: () => stickerDialog.close() }, '×')), tray);

  const el = h('div.board', { dataset: { style } },
    h('div.board-bar', arrangeButton, h('div.board-finish', note, saveButton)),
    pile, stage, dock, stickerDialog);

  // ---- data ----------------------------------------------------------------------------------------------------------
  const sizeOf = (p) => {
    if (isSticker(p)) return { w: p.w, h: p.w / (stickerDef(p)?.aspect ?? 1) };
    const it = items.get(p.key); const w = p.w, hh = w / (it?.aspect ?? 1); const pad = padOf(style, w); return { w: w + pad * 2, h: hh + pad * 2.4 };
  };
  // what is drawn: prints that still exist, and stickers once the kit is in
  const onBoard = () => (board?.pieces ?? []).filter((p) => (isSticker(p) ? !!stickerDef(p) : items.has(p.key)));
  const printsUp = () => (board?.pieces ?? []).filter((p) => !isSticker(p) && items.has(p.key));
  async function needKit() {
    if (!kit) { kit = await loadKit(theme).catch(() => null); if (alive) fit(); }
    return kit;
  }
  const loadImage = (blob) => new Promise((resolve) => {
    if (!blob) { resolve(null); return; }
    const u = URL.createObjectURL(blob); urls.add(u);
    const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => resolve(null);
    img.src = u;
  });

  let loading = null;
  async function refresh(strips, collages) {
    if (!board) {
      loading ??= getBoard(theme.id);
      const b = await loading;
      if (!b) { el.hidden = true; return; }
      if (board) return refresh(strips, collages);
      board = b;
      board.pieces ??= [];
      if (theme.gallery?.board?.texture) {
        texture = await new Promise((resolve) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = theme.base + theme.gallery.board.texture; });
      }
    }
    const next = new Map();
    const list = [
      ...strips.map((s) => ({ key: `strip:${s.id}`, kind: 'strip', id: s.id, created: s.created, blob: s.thumb, label: `strip from ${new Date(s.created).toLocaleDateString()}` })),
      ...(collages ?? []).map((c) => ({ key: `collage:${c.id}`, kind: 'collage', id: c.id, created: c.updated, blob: c.thumb, size: c.size, label: `collage from ${new Date(c.updated).toLocaleDateString()}` })),
    ];
    await Promise.all(list.map(async (it) => {
      const old = items.get(it.key);
      const image = old?.blob === it.blob ? old.image : await loadImage(it.blob);
      const S = SIZES[it.size];
      const aspect = image ? image.width / image.height : S ? S.width / S.height : 1 / 3;
      next.set(it.key, { ...it, image, aspect });
    }));
    if (!alive) return;
    items = next;
    // every print waits in the pile until it is put up by hand; nothing is placed for you
    if (board.pieces.some(isSticker)) needKit();
    showPile();
    fit();
  }

  function place(it, select = true, at = null) {
    const w = defaultWidth(it.aspect);
    const spot = at ?? freeSpot(printsUp(), sizeOf, w + padOf(style, w) * 2, w / it.aspect + padOf(style, w) * 2.4);
    const r = (Math.sin(it.key.length * 12.9898 + it.created) * 43758.5453) % 1;
    const p = { key: it.key, x: spot.x, y: spot.y, w, rot: r * 0.09 };
    board.pieces = board.pieces.filter((q) => q.key !== it.key);
    board.pieces.push(p);
    if (select) selected = p.key;
    return p;
  }

  function showPile() {
    const placed = new Set(board.pieces.map((p) => p.key));
    const waiting = [...items.values()].filter((it) => !placed.has(it.key)).sort((a, b) => b.created - a.created);
    pile.hidden = !waiting.length;
    placeAll.hidden = !arranging;
    dockPlaceAll.hidden = !arranging || !waiting.length;
    pileHint.textContent = arranging ? 'Drag one onto the board, or tap it.' : 'Tap Arrange to put these up.';
    pileList.replaceChildren(...waiting.map((it) => h('li', h('button.board-pile-item', {
      type: 'button', dataset: { kind: it.kind }, 'aria-label': arranging ? `Put the ${it.label} on the board` : `Open the ${it.label}`,
      onclick: () => {
        if (dragged) { dragged = false; return; }
        if (arranging) { place(it); changed(); showPile(); } else open(it.kind, it.id);
      },
      onpointerdown: (e) => startFromPile(e, it),
    }, it.image ? h('img', { src: it.image.src, alt: '', draggable: 'false' }) : h('span.board-pile-blank')))));
  }

  // ---- drawing -------------------------------------------------------------------------------------------------------
  let view = { k: 1, H: 1300 };
  let surface = null;   // the surface, painted once per size
  let frame = 0;
  function fit() {
    if (!board) return;
    const width = stage.clientWidth || 320;
    const H = boardHeight(onBoard(), sizeOf);
    const k = width / UNIT;
    let dpr = Math.min(devicePixelRatio || 1, 2);
    while (width * H * k * dpr * dpr > MAX_PIXELS && dpr > 1) dpr -= 0.25;
    const cw = Math.round(width * dpr), ch = Math.round(H * k * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw; canvas.height = ch;
      canvas.style.width = `${width}px`; canvas.style.height = `${Math.round(H * k)}px`;
      surface = document.createElement('canvas');
      surface.width = cw; surface.height = ch;
      const sg = surface.getContext('2d');
      sg.scale(cw / UNIT, cw / UNIT);
      paintSurface(sg, { style, colors, H, texture, paintTexture });
    }
    view = { k, H, dpr };
    draw();
  }
  function draw() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!alive || !board) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(surface, 0, 0);
      g.setTransform(canvas.width / UNIT, 0, 0, canvas.width / UNIT, 0, 0);
      paintPieces(g, { style, colors, pieces: drawList(), paintSticker: cachedSticker });
      placeSelection();
    });
  }
  const drawList = () => onBoard().map((p) => (isSticker(p) ? { ...p, sticker: stickerDef(p) } : { ...p, aspect: items.get(p.key).aspect, image: items.get(p.key).image }));
  // a drawn sticker is painted once per size step and reused, so dragging stays smooth
  const stickerCache = new Map();
  function cachedSticker(cg, def, box) {
    const px = box.w * (cg.getTransform().a || 1);
    const step = Math.max(32, Math.ceil(px / 48) * 48);
    const key = `${def.id}@${step}`;
    let art = stickerCache.get(key);
    if (!art) {
      const aspect = def.aspect ?? 1;
      art = document.createElement('canvas');
      art.width = step; art.height = Math.max(1, Math.round(step / aspect));
      drawSticker(art.getContext('2d'), def, { cx: art.width / 2, cy: art.height / 2, w: art.width });
      stickerCache.set(key, art);
    }
    const h2 = box.w / (def.aspect ?? 1);
    cg.save(); cg.translate(box.cx, box.cy); cg.rotate(box.rot); cg.drawImage(art, -box.w / 2, -h2 / 2, box.w, h2); cg.restore();
  }
  const resizeObserver = new ResizeObserver(() => fit());
  resizeObserver.observe(stage);

  const selectedPiece = () => (arranging && board?.pieces.find((p) => p.key === selected)) || null;
  function placeSelection() {
    const p = selectedPiece();
    selection.hidden = !p;
    tools.hidden = !p;
    if (!p) return;
    pileButton.textContent = isSticker(p) ? 'Remove' : 'Back to pile';
    const s = sizeOf(p), k = view.k;
    Object.assign(selection.style, {
      left: `${p.x * k}px`, top: `${p.y * k}px`, width: `${s.w * k}px`, height: `${s.h * k}px`,
      transform: `translate(-50%, -50%) rotate(${p.rot ?? 0}rad)`,
    });
  }

  function setArranging(on) {
    arranging = on;
    arrangeButton.setAttribute('aria-pressed', String(on));
    arrangeButton.textContent = on ? 'Done' : 'Arrange';
    el.dataset.arranging = String(on);
    dock.hidden = !on;
    if (on) setDockOpen(true);
    if (!on) selected = null;
    note.textContent = on ? 'Select a piece: the corner handle turns and resizes it.' : '';
    showPile();
    draw();
  }

  // ---- saving positions ------------------------------------------------------------------------------------------------
  let saveTimer = 0;
  function changed() {
    fit(); draw();
    exported = null;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 500);
  }
  function persist() {
    clearTimeout(saveTimer); saveTimer = 0;
    if (!board) return Promise.resolve();
    board.pieces = board.pieces.map(({ key, sticker, x, y, w, rot }) => (sticker ? { key, sticker, x, y, w, rot } : { key, x, y, w, rot }));
    delete board.emptied;
    return putBoard(board).then(() => { board.updated = Date.now(); prepare().catch(() => {}); });
  }

  // ---- pointer ---------------------------------------------------------------------------------------------------------
  function hit(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const px = (clientX - r.left) / view.k, py = (clientY - r.top) / view.k;
    const list = arranging ? onBoard() : printsUp();   // outside Arrange, stickers stay put and prints can be grabbed through them
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i], s = sizeOf(p);
      const dx = px - p.x, dy = py - p.y, c = Math.cos(-(p.rot ?? 0)), sn = Math.sin(-(p.rot ?? 0));
      if (Math.abs(dx * c - dy * sn) <= s.w / 2 && Math.abs(dx * sn + dy * c) <= s.h / 2) return p;
    }
    return null;
  }

  let gesture = null;
  let dragged = false;   // a drag off the pile is not also a tap
  function listen() {
    stage.addEventListener('pointermove', onDrag);
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }
  function startMove(e) {
    if (e.target === handle || (e.button !== undefined && e.button !== 0)) return;
    const p = hit(e.clientX, e.clientY);
    const canDrag = true;   // prints move in and out of Arrange (touch scrolling is held off by onTouchStart)
    if (arranging) { selected = p?.key ?? null; draw(); }
    if (!p) return;
    if (canDrag) e.preventDefault();
    gesture = { kind: 'move', key: p.key, id: e.pointerId, x: e.clientX, y: e.clientY, ix: p.x, iy: p.y, moved: false, canDrag };
    if (canDrag) stage.setPointerCapture(e.pointerId);
    listen();
  }
  function startFromPile(e, it) {
    if (!arranging || (e.button !== undefined && e.button !== 0)) return;
    // drag a print off the pile: it appears on the board under the finger once the finger reaches the board
    e.preventDefault();   // no native image drag, which would cancel the pointer
    gesture = { kind: 'pile', item: it, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const target = e.currentTarget;
    const move = (ev) => {
      if (ev.pointerId !== gesture?.id) return;
      const r = canvas.getBoundingClientRect();
      if (ev.clientY > r.top + 10 && !gesture.moved) {
        gesture.moved = true;
        const p = place(it, true, { x: (ev.clientX - r.left) / view.k, y: (ev.clientY - r.top) / view.k });
        gesture = { kind: 'move', key: p.key, id: ev.pointerId, x: ev.clientX, y: ev.clientY, ix: p.x, iy: p.y, moved: true, canDrag: true, fromPile: true };
        target.style.visibility = 'hidden';   // the pile is rebuilt when the finger lets go (keeps the drag alive)
        fit();
      }
      if (gesture.kind === 'move') onDrag(ev);
    };
    const up = (ev) => {
      if (ev.pointerId !== gesture?.id && gesture) return;
      target.removeEventListener('pointermove', move); target.removeEventListener('pointerup', up); target.removeEventListener('pointercancel', up);
      const was = gesture; gesture = null;
      if (was?.kind === 'move') { dragged = true; setTimeout(() => { dragged = false; }, 400); changed(); showPile(); play('sticker'); }
    };
    target.addEventListener('pointermove', move); target.addEventListener('pointerup', up); target.addEventListener('pointercancel', up);
  }
  function startTurn(e) {
    const p = selectedPiece();
    if (!p) return;
    e.preventDefault(); e.stopPropagation();
    const r = canvas.getBoundingClientRect();
    const cx = r.left + p.x * view.k, cy = r.top + p.y * view.k;
    gesture = { kind: 'turn', key: p.key, id: e.pointerId, cx, cy, w: p.w, rot: p.rot ?? 0, moved: false,
      dist: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, angle: Math.atan2(e.clientY - cy, e.clientX - cx), canDrag: true };
    stage.setPointerCapture(e.pointerId);
    listen();
  }
  // On touch, a finger that lands on a print moves the print instead of scrolling the page.
  function onTouchStart(e) {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (arranging || hit(t.clientX, t.clientY)) e.preventDefault();
  }
  stage.addEventListener('touchstart', onTouchStart, { passive: false });
  function onDrag(e) {
    if (!gesture || e.pointerId !== gesture.id || !gesture.canDrag) return;
    const p = board.pieces.find((q) => q.key === gesture.key);
    if (!p) return;
    if (gesture.kind === 'move') {
      const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
      if (!gesture.moved && Math.hypot(dx, dy) < 5) return;
      if (!gesture.moved && arranging) {   // picked up: it comes to the front
        board.pieces = [...board.pieces.filter((q) => q !== p), p];
        if (arranging) selected = p.key;
      }
      gesture.moved = true;
      p.x = clamp(gesture.ix + dx / view.k, 0, UNIT);
      p.y = clamp(gesture.iy + dy / view.k, 40, view.H + 200);
    } else {
      gesture.moved = true;
      const d = Math.hypot(e.clientX - gesture.cx, e.clientY - gesture.cy);
      p.w = clamp(gesture.w * (d / gesture.dist), ...(isSticker(p) ? [30, 500] : [70, 700]));
      let rot = gesture.rot + Math.atan2(e.clientY - gesture.cy, e.clientX - gesture.cx) - gesture.angle;
      const snap = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
      if (Math.abs(rot - snap) < 0.05) rot = snap;
      p.rot = rot;
    }
    draw();
  }
  function endDrag(e) {
    if (!gesture || e.pointerId !== gesture.id) return;
    stage.removeEventListener('pointermove', onDrag);
    stage.removeEventListener('pointerup', endDrag);
    stage.removeEventListener('pointercancel', endDrag);
    const done = gesture; gesture = null;
    if (done.moved) { changed(); return; }
    if (done.kind === 'move' && e.type === 'pointerup' && !arranging) {
      const it = items.get(done.key);
      if (it) open(it.kind, it.id);
    }
  }
  let wheelTimer = 0;
  function onWheel(e) {
    const p = selectedPiece();
    if (!p) return;
    e.preventDefault();
    p.w = clamp(p.w * (e.deltaY < 0 ? 1.06 : 1 / 1.06), ...(isSticker(p) ? [30, 500] : [70, 700]));
    draw();
    clearTimeout(wheelTimer); wheelTimer = setTimeout(changed, 250);
  }
  function onKey(e) {
    const p = selectedPiece();
    if (!arranging) {
      if (e.key === 'Enter') { const last = onBoard().at(-1); if (last) { const it = items.get(last.key); open(it.kind, it.id); } }
      return;
    }
    if (!p) {
      if (e.key === 'Enter' && onBoard().length) { selected = onBoard().at(-1).key; draw(); e.preventDefault(); }
      return;
    }
    const step = e.shiftKey ? 50 : 10;
    const limits = isSticker(p) ? [30, 500] : [70, 700];
    const act = {
      ArrowLeft: () => { p.x -= step; }, ArrowRight: () => { p.x += step; }, ArrowUp: () => { p.y -= step; }, ArrowDown: () => { p.y += step; },
      '+': () => { p.w = clamp(p.w * 1.08, ...limits); }, '=': () => { p.w = clamp(p.w * 1.08, ...limits); }, '-': () => { p.w = clamp(p.w / 1.08, ...limits); },
      '[': () => { p.rot = (p.rot ?? 0) - Math.PI / 36; }, ']': () => { p.rot = (p.rot ?? 0) + Math.PI / 36; },
    }[e.key];
    if (act) { e.preventDefault(); act(); p.x = clamp(p.x, 0, UNIT); p.y = Math.max(40, p.y); changed(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); toPile(); return; }
    if (e.key === 'Escape') { selected = null; draw(); return; }
    if (e.key === 'n' || e.key === 'p') {
      const list = onBoard(), i = list.indexOf(p), n = list.length;
      selected = list[(i + (e.key === 'n' ? 1 : n - 1)) % n].key; draw();
    }
  }

  function toFront() {
    const p = selectedPiece();
    if (!p) return;
    board.pieces = [...board.pieces.filter((q) => q !== p), p];
    changed();
  }
  function toBack() {   // under everything else on the board (still above the board's own surface)
    const p = selectedPiece();
    if (!p) return;
    board.pieces = [p, ...board.pieces.filter((q) => q !== p)];
    changed();
  }
  function toPile() {
    const p = selectedPiece();
    if (!p) return;
    board.pieces = board.pieces.filter((q) => q !== p);
    selected = null;
    changed(); showPile();
    stage.focus({ preventScroll: true });
  }
  function clearBoard() {   // every print goes back to the pile; the stickers stay where they are
    if (!printsUp().length) return;
    board.pieces = board.pieces.filter((p) => isSticker(p));
    selected = null;
    changed(); showPile();
    play('sticker');
  }

  // ---- stickers -------------------------------------------------------------------------------------------------------
  async function openStickers() {
    stickersButton.disabled = true;
    const k = await needKit();
    stickersButton.disabled = false;
    if (!k || !alive) return;
    if (!tray.childElementCount) {
      tray.replaceChildren(...k.stickers.map((d) => h('button.collage-piece', {
        type: 'button', title: d.name, 'aria-label': `Add ${d.name}`, onclick: () => addSticker(d),
      }, h('img', { src: piecePreviewOf(d), alt: '' }), h('span', d.name))));
    }
    stickerDialog.showModal();
  }
  const piecePreviewOf = (d) => {
    const c = document.createElement('canvas'), H = 110, aspect = d.aspect ?? 1;
    c.height = H; c.width = Math.max(1, Math.round(H * Math.min(aspect, 2.4)));
    const w = Math.min(c.width, H * aspect) * 0.92;
    drawSticker(c.getContext('2d'), d, { cx: c.width / 2, cy: H / 2, w });
    return c.toDataURL('image/png');
  };
  function addSticker(def) {
    stickerDialog.close();
    // into the middle of what is on screen
    const r = canvas.getBoundingClientRect();
    const midY = (Math.min(innerHeight, r.bottom) + Math.max(0, r.top)) / 2;
    const p = { key: `sticker:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, sticker: def.id,
      x: UNIT / 2 + (Math.random() - 0.5) * 120, y: clamp((midY - r.top) / view.k, 80, view.H - 80), w: 110, rot: (Math.random() - 0.5) * 0.3 };
    board.pieces.push(p);
    selected = p.key;
    changed();
    play('sticker');
    stage.focus({ preventScroll: true });
  }
  function placeEverything() {
    const placed = new Set(board.pieces.map((p) => p.key));
    for (const it of [...items.values()].filter((i) => !placed.has(i.key)).sort((a, b) => a.created - b.created)) place(it, false);
    board.pieces = [...board.pieces.filter((p) => !isSticker(p)), ...board.pieces.filter(isSticker)];   // stickers stay on top
    changed(); showPile();
    play('sticker');
  }

  // ---- save the board to Photos ------------------------------------------------------------------------------------
  let exported = null;
  async function render() {
    const W = 1080, k = W / UNIT, H = view.H;
    const c = document.createElement('canvas');
    c.width = W; c.height = Math.round(H * k);
    const cg = c.getContext('2d');
    cg.scale(k, k);
    paintSurface(cg, { style, colors, H, texture, paintTexture });
    paintPieces(cg, { style, colors, pieces: drawList(), paintSticker: (gg, def, box) => drawSticker(gg, def, { ...box }) });
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/jpeg', 0.9));
  }
  async function prepare() {
    if (!exported) exported = render();
    return exported;
  }
  async function onSave() {
    const blob = await (exported ?? null);
    if (!blob) {
      saveButton.disabled = true;
      note.textContent = 'Preparing your board…';
      const b = await prepare().catch(() => null);
      saveButton.disabled = false;
      if (!b) { note.textContent = 'The board could not be saved. Please try again.'; return; }
      if (canShareImage(b)) { note.textContent = 'Ready. Tap Save board again.'; return; }   // iPhone needs a fresh tap
      return finish(b);
    }
    return finish(blob);
  }
  async function finish(blob) {
    const outcome = await saveImage(blob, boardFilename());
    note.textContent = { shared: 'Saved.', downloaded: 'Downloaded to your device.', cancelled: '' }[outcome];
    if (outcome !== 'cancelled') play('save');
  }

  return {
    el,
    refresh,
    shown() { fit(); },
    destroy() {
      if (saveTimer) persist();
      alive = false;
      if (stickerDialog.open) stickerDialog.close();
      stage.removeEventListener('touchstart', onTouchStart);
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}
