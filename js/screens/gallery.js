// The gallery: every strip printed on this device, newest first. Open one to see it large, save it again or
// delete it. Strips are kept only in this browser (js/gallery-store.js). Each theme dresses the page through
// theme.json `gallery` ({ style, title, intro, empty }) and its own stylesheet (`.gallery[data-style=…]`).

import { h } from '../ui.js';
import { currentTheme, getTheme, themeIds } from '../themes.js';
import { play, soundToggle } from '../sound.js';
import { saveImage, canShareImage, stripFilename } from '../save.js';
import { listStrips, getStrip, deleteStrip, clearStrips } from '../gallery-store.js';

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

  const page = h('main.gallery', { dataset: { style: g.style ?? 'grid' } },
    h('header.gallery-head',
      h('h2.gallery-title', g.title ?? 'Gallery'),
      h('p.gallery-intro', g.intro ?? KEEP_NOTE),
      h('div.gallery-meta', count, clearButton)),
    grid, empty, unavailable,
    g.intro ? h('p.gallery-keep', KEEP_NOTE) : null);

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
    page, viewer);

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
    if (!strips.length) viewer.close();
    else open(Math.min(index, strips.length - 1));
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

  return () => {
    alive = false;
    if (viewer.open) viewer.close();
    urls.forEach((u) => URL.revokeObjectURL(u));
  };
}
