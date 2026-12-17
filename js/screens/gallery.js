// The gallery: every strip printed on this device, newest first. Open one to see it large, save it again or
// delete it. Strips are kept only in this browser (js/gallery-store.js). Each theme dresses the page through
// theme.json `gallery` ({ style, title, intro, empty }) and its own stylesheet (`.gallery[data-style=…]`).

import { h } from '../ui.js';
import { currentTheme, getTheme, themeIds } from '../themes.js';
import { play, soundToggle } from '../sound.js';
import { saveImage, canShareImage, stripFilename } from '../save.js';
import { listStrips, getStrip, deleteStrip, clearStrips, listCollages, putCollage, deleteCollage, newId } from '../gallery-store.js';
import { SIZES, loadKit, fromTemplate, renderPage } from '../collage/render.js';
import { createBoard } from './gallery-board.js';

const KEEP_NOTE = 'Kept only on this device. Save to Photos to keep a strip for good.';

const dateLabel = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
// a stable small tilt per strip, for themes that hang or pin their prints at an angle
const tiltOf = (id) => { let n = 0; for (const c of id) n = (n * 31 + c.charCodeAt(0)) | 0; return ((Math.abs(n) % 7) - 3) * 0.9; };

export async function mount(root, ctx) {
  const theme = currentTheme();
  const g = theme.gallery ?? {};
  const urls = new Set();
  const urlOf = (blob) => { const u = URL.createObjectURL(blob); urls.add(u); return u; };
  const thumbUrls = new Set();
  const thumbUrl = (blob) => { const u = urlOf(blob); thumbUrls.add(u); return u; };

  const count = h('p.gallery-count', { role: 'status' });
  const clearButton = h('button.text-button.gallery-clear', { type: 'button', onclick: onClear, hidden: true }, 'Clear gallery');
  const grid = h('ul.gallery-grid', { role: 'list' });
  const empty = h('div.gallery-empty', { hidden: true },
    h('p', g.empty ?? 'No strips yet. Print one and it will appear here.'),
    h('button.shutter', { type: 'button', onclick: () => ctx.go('camera') }, h('span.shutter-label', 'Take photos')));
  const unavailable = h('p.gallery-empty', { hidden: true },
    'This browser is not keeping photos for Digibooth (private browsing can do this). Strips can still be saved to your device when you print them.');

  // ---- tabs: Board | Strips | Collages -------------------------------------------------------------------------------
  const asked = new URLSearchParams(location.hash.split('?')[1] ?? '').get('tab');
  let tab = ['strips', 'collages'].includes(asked) ? asked : 'board';
  const tabButtons = [['board', 'Board'], ['strips', 'Strips'], ['collages', 'Collages']].map(([id, label]) => h('button.gallery-tab', {
    type: 'button', role: 'tab', id: `gallery-tab-${id}`, 'aria-controls': `gallery-panel-${id}`, dataset: { tab: id },
    onclick: () => showTab(id),
  }, label));
  const stripsPanel = h('section.gallery-panel', { id: 'gallery-panel-strips', role: 'tabpanel', 'aria-labelledby': 'gallery-tab-strips' },
    h('div.gallery-meta', count, clearButton), grid, empty, unavailable);

  const collageGrid = h('ul.gallery-grid.collage-grid', { role: 'list' });
  const collageEmpty = h('p.gallery-empty', { hidden: true }, 'No collages yet. Start one from a template, then fill it with your strips.');
  const collagesPanel = h('section.gallery-panel', { id: 'gallery-panel-collages', role: 'tabpanel', 'aria-labelledby': 'gallery-tab-collages' },
    h('div.gallery-meta', h('button.shutter.collage-new', { type: 'button', onclick: () => newCollage() }, h('span.shutter-label', 'New collage'))),
    collageGrid, collageEmpty);

  // the board: every strip and collage, arranged by hand on this booth's wall / page / corkboard
  const board = createBoard({ theme, open: (kind, id) => (kind === 'strip' ? openStrip(id) : openCollage(id)) });
  const boardEmpty = h('div.gallery-empty', { hidden: true },
    h('p', g.empty ?? 'No strips yet. Print one and it will appear here.'),
    h('button.shutter', { type: 'button', onclick: () => ctx.go('camera') }, h('span.shutter-label', 'Take photos')));
  const boardPanel = h('section.gallery-panel', { id: 'gallery-panel-board', role: 'tabpanel', 'aria-labelledby': 'gallery-tab-board' },
    board.el, boardEmpty);
  async function refreshBoard() {
    const [s, c] = await Promise.all([listStrips(), listCollages()]);
    if (!alive) return;
    const any = (s?.length ?? 0) + (c?.length ?? 0) > 0;
    boardEmpty.hidden = any || s === null;
    board.el.hidden = !any;
    await board.refresh(s ?? [], c ?? []);
  }

  function showTab(id) {
    tab = id;
    tabButtons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
    boardPanel.hidden = id !== 'board';
    stripsPanel.hidden = id !== 'strips';
    collagesPanel.hidden = id !== 'collages';
    page.dataset.tab = id;
    history.replaceState(null, '', id === 'board' ? '#/gallery' : `#/gallery?tab=${id}`);
    if (id === 'collages') refreshCollages();
    if (id === 'board') refreshBoard().then(() => board.shown());
  }

  const page = h('main.gallery', { dataset: { style: g.style ?? 'grid' } },
    h('header.gallery-head',
      h('h2.gallery-title', g.title ?? 'Gallery'),
      h('p.gallery-intro', g.intro ?? KEEP_NOTE),
      h('div.gallery-tabs', { role: 'tablist', 'aria-label': 'Gallery' }, ...tabButtons)),
    boardPanel, stripsPanel, collagesPanel,
    g.intro ? h('p.gallery-keep', KEEP_NOTE) : null);

  const chooser = h('dialog.collage-chooser', { 'aria-labelledby': 'chooser-title', dataset: { style: g.style ?? 'grid' } });
  chooser.addEventListener('click', (e) => { if (e.target === chooser) chooser.close(); });

  // ---- the viewer: one strip large, with save, delete, previous and next -------------------------------------------
  const viewImg = h('img.viewer-strip', { alt: '' });
  const viewDate = h('p.viewer-date');
  const viewNote = h('p.viewer-note', { role: 'status' });
  const saveButton = h('button.shutter', { type: 'button', onclick: onSave }, h('span.shutter-label', 'Save'));
  const deleteButton = h('button.text-button.viewer-delete', { type: 'button', onclick: onDelete }, 'Delete');
  const prev = h('button.viewer-nav', { type: 'button', 'aria-label': 'Previous strip', onclick: () => step(-1) }, '‹');
  const next = h('button.viewer-nav', { type: 'button', 'aria-label': 'Next strip', onclick: () => step(1) }, '›');
  const viewer = h('dialog.gallery-viewer', { 'aria-label': 'Strip', dataset: { style: g.style ?? 'grid' } },
    h('button.viewer-close', { type: 'button', 'aria-label': 'Close', onclick: () => viewer.close() }, '×'),
    h('div.viewer-body', prev, h('figure.viewer-print', viewImg), next),
    h('div.viewer-actions', viewDate, saveButton, viewNote, deleteButton));
  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  viewer.addEventListener('close', () => { current = null; viewImg.removeAttribute('src'); });

  root.append(
    h('header.topbar',
      h('button.back', { type: 'button', onclick: () => ctx.go('landing'), 'aria-label': 'Back to the booth' }, '‹ Booth'),
      h('h1.wordmark', 'Digibooth'),
      soundToggle()),
    page, viewer, chooser);

  let strips = [];
  let current = null; // { index, record }
  let alive = true;
  // theme names, to label strips printed in another booth
  const names = Object.fromEntries(await Promise.all(themeIds().map(async (id) => [id, (await getTheme(id).catch(() => null))?.name])));

  async function refresh() {
    const list = await listStrips();
    if (!alive) return;
    thumbUrls.forEach((u) => { URL.revokeObjectURL(u); urls.delete(u); });
    thumbUrls.clear();
    unavailable.hidden = list !== null;
    strips = list ?? [];
    empty.hidden = list === null || strips.length > 0;
    clearButton.hidden = strips.length === 0;
    count.textContent = strips.length ? `${strips.length} ${strips.length === 1 ? 'strip' : 'strips'}` : '';
    grid.replaceChildren(...strips.map((s, i) => {
      const from = s.theme !== theme.id && names[s.theme];
      return h('li.gallery-item', { style: `--tilt: ${tiltOf(s.id)}deg`, dataset: { layout: s.layout } },
        h('button.gallery-open', { type: 'button', onclick: () => open(i), 'aria-label': `Open the strip from ${dateLabel(s.created)}` },
          h('img.gallery-thumb', { src: thumbUrl(s.thumb), alt: '', loading: 'lazy', decoding: 'async' }),
          h('span.gallery-date', dateLabel(s.created)),
          from ? h('span.gallery-from', from) : null));
    }));
  }

  async function open(index) {
    const summary = strips[index];
    if (!summary) return;
    const record = await getStrip(summary.id);
    if (!alive || !record) return;
    current = { index, record };
    viewImg.src = urlOf(record.blob);
    viewImg.alt = `Photo strip from ${dateLabel(record.created)}`;
    viewImg.dataset.layout = record.layout;
    viewDate.textContent = dateLabel(record.created);
    viewNote.textContent = '';
    saveButton.querySelector('.shutter-label').textContent = canShareImage(record.blob) ? 'Save to Photos' : 'Download';
    deleteButton.textContent = 'Delete';
    delete deleteButton.dataset.confirm;
    prev.disabled = index === 0;
    next.disabled = index === strips.length - 1;
    if (!viewer.open) viewer.showModal();
  }

  async function openStrip(id) {
    if (!strips.some((s) => s.id === id)) await refresh();
    const i = strips.findIndex((s) => s.id === id);
    if (i >= 0) open(i);
  }

  function step(d) {
    if (current) open(Math.max(0, Math.min(strips.length - 1, current.index + d)));
  }

  async function onSave() {
    if (!current) return;
    const outcome = await saveImage(current.record.blob, stripFilename(new Date(current.record.created)));
    viewNote.textContent = { shared: 'Saved.', downloaded: 'Downloaded to your device.', cancelled: '' }[outcome];
    if (outcome !== 'cancelled') play('save');
  }

  // Two taps to delete: the first asks, the second removes.
  async function onDelete() {
    if (!current) return;
    if (!deleteButton.dataset.confirm) {
      deleteButton.dataset.confirm = 'true';
      deleteButton.textContent = 'Tap again to delete';
      return;
    }
    const { index, record } = current;
    if (!(await deleteStrip(record.id))) { viewNote.textContent = 'The strip could not be deleted.'; return; }
    await refresh();
    if (tab === 'board') refreshBoard();
    if (!strips.length) viewer.close();
    else open(Math.min(index, strips.length - 1));
  }

  // ---- collages ------------------------------------------------------------------------------------------------------
  const collageUrls = new Set();
  async function refreshCollages() {
    const list = await listCollages();
    if (!alive) return;
    collageUrls.forEach((u) => { URL.revokeObjectURL(u); urls.delete(u); });
    collageUrls.clear();
    const pages = list ?? [];
    collageEmpty.hidden = pages.length > 0;
    collageGrid.replaceChildren(...pages.map((c) => {
      const del = h('button.text-button.collage-del', { type: 'button', onclick: () => removeCollage(c, del) }, 'Delete');
      const u = c.thumb ? urlOf(c.thumb) : null;
      if (u) collageUrls.add(u);
      return h('li.gallery-item.collage-item', { style: `--tilt: ${tiltOf(c.id)}deg`, dataset: { size: c.size } },
        h('button.gallery-open', { type: 'button', onclick: () => openCollage(c.id), 'aria-label': `Open the collage from ${dateLabel(c.updated)}` },
          u ? h('img.gallery-thumb', { src: u, alt: '', loading: 'lazy' }) : h('span.gallery-thumb.collage-blank'),
          h('span.gallery-date', dateLabel(c.updated))),
        del);
    }));
  }
  const openCollage = (id) => { location.hash = `#/collage?id=${encodeURIComponent(id)}`; };
  async function removeCollage(c, button) {
    if (!button.dataset.confirm) {
      button.dataset.confirm = 'true';
      button.textContent = 'Tap again to delete';
      setTimeout(() => { if (alive && button.isConnected) { delete button.dataset.confirm; button.textContent = 'Delete'; } }, 4000);
      return;
    }
    await deleteCollage(c.id);
    refreshCollages();
  }

  // The new-collage chooser: a card per template (and Blank), and the page size.
  let newSize = '9:16';
  async function newCollage() {
    const kit = await loadKit(theme);
    if (!alive) return;
    const sizeButtons = Object.values(SIZES).map((s) => h('button.choice', {
      type: 'button', 'aria-pressed': String(s.id === newSize), dataset: { size: s.id },
      onclick: () => { newSize = s.id; sizeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === newSize))); drawCards(); },
    }, s.name));
    const cards = h('ul.chooser-cards', { role: 'list' });
    const templates = [...kit.templates, { id: 'blank', name: 'Blank page', background: kit.backgrounds[1]?.id ?? 'plain', items: [] }];
    function drawCards() {
      cards.replaceChildren(...templates.map((t) => {
        const pg = fromTemplate(t, newSize, theme);
        const S = SIZES[newSize];
        const c = document.createElement('canvas');
        c.width = 216; c.height = Math.round((216 * S.height) / S.width);
        const cg = c.getContext('2d');
        cg.scale(216 / S.width, 216 / S.width);
        renderPage(cg, pg, S.width, S.height, kit, null, { editing: true });
        return h('li', h('button.chooser-card', { type: 'button', onclick: () => create(t) }, c, h('span', t.name)));
      }));
    }
    async function create(t) {
      const pg = { ...fromTemplate(t, newSize, theme), id: newId(), created: Date.now() };
      const ok = await putCollage(pg);
      chooser.close();
      if (ok) openCollage(pg.id);
    }
    drawCards();
    chooser.replaceChildren(
      h('div.collage-picker-head', h('h2', { id: 'chooser-title' }, 'New collage'),
        h('button.viewer-close', { type: 'button', 'aria-label': 'Close', onclick: () => chooser.close() }, '×')),
      h('p.chooser-intro', 'Pick a starting point. Everything on it can be moved, swapped or removed.'),
      h('div.collage-sizes', { role: 'group', 'aria-label': 'Page size' }, ...sizeButtons),
      cards);
    chooser.showModal();
  }

  async function onClear() {
    if (!clearButton.dataset.confirm) {
      clearButton.dataset.confirm = 'true';
      clearButton.textContent = `Delete all ${strips.length}? Tap again`;
      setTimeout(() => { if (alive) { delete clearButton.dataset.confirm; clearButton.textContent = 'Clear gallery'; } }, 4000);
      return;
    }
    delete clearButton.dataset.confirm;
    clearButton.textContent = 'Clear gallery';
    await clearStrips();
    refresh();
  }

  await refresh();
  showTab(tab);

  return () => {
    alive = false;
    board.destroy();
    if (viewer.open) viewer.close();
    if (chooser.open) chooser.close();
    urls.forEach((u) => URL.revokeObjectURL(u));
  };
}
