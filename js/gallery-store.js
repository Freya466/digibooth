// The gallery's storage: printed strips and collage pages kept in this browser (IndexedDB), never sent anywhere.
// Strip: { id, created, theme, layout, filter, blob (the full print, JPEG), thumb (a small JPEG) }.
// Collage page: { id, created, updated, theme, size, background, items, thumb } (see js/collage/render.js).
// Board: { id (the booth's theme id), pieces: [{ key: '<strip|collage>:<id>', x, y, w, rot }] (stacking order) } — where strips and collages are
// arranged on that booth's gallery board (see js/board.js). Only positions; the pictures stay in their own stores.
// Every function fails softly: if storage is unavailable (private browsing, quota), callers get null / [].

const DB = 'digibooth-gallery';
const STORE = 'strips';
const PAGES = 'collages';
const BOARDS = 'boards';
const THUMB_W = 360;

let dbPromise = null;

function open() {
  if (!('indexedDB' in globalThis)) return Promise.resolve(null);
  dbPromise ??= new Promise((resolve) => {
    const req = indexedDB.open(DB, 3);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (e.oldVersion < 1) db.createObjectStore(STORE, { keyPath: 'id' }).createIndex('created', 'created');
      if (e.oldVersion < 2) db.createObjectStore(PAGES, { keyPath: 'id' });
      if (e.oldVersion < 3) db.createObjectStore(BOARDS, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
  return dbPromise;
}

async function run(mode, fn, store = STORE) {
  const db = await open();
  if (!db) return null;
  return new Promise((resolve) => {
    let out;
    let tx;
    try { tx = db.transaction(store, mode); out = fn(tx.objectStore(store)); } catch { resolve(null); return; }
    tx.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
    tx.onerror = () => resolve(null);
    tx.onabort = () => resolve(null);
  });
}

export async function makeThumb(blob, maxW = THUMB_W) {
  try {
    const bmp = await createImageBitmap(blob);
    const w = Math.min(maxW, bmp.width), h = Math.round((bmp.height * w) / bmp.width);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
  } catch {
    return blob;
  }
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Asks the browser to keep the gallery's storage (helps against Safari clearing it). Fire and forget. */
export function askToKeep() {
  navigator.storage?.persist?.().catch(() => {});
}

/** Adds a strip, or replaces the one with `id` (a re-print of the same session). Returns the id, or null. */
export async function putStrip({ id = null, blob, theme, layout, filter, created = Date.now() }) {
  const thumb = await makeThumb(blob);
  const record = { id: id ?? newId(), created, theme, layout, filter, blob, thumb };
  const key = await run('readwrite', (s) => s.put(record));
  if (key == null) return null;
  askToKeep();
  return record.id;
}

/** Every strip, newest first, without the full image (use getStrip for that). Null if storage is unavailable. */
export async function listStrips() {
  const all = await run('readonly', (s) => s.getAll());
  if (!all) return (await open()) ? [] : null;
  return all.map(({ blob, ...rest }) => rest).sort((a, b) => b.created - a.created);
}

/** One strip with its full image, or null. */
export const getStrip = async (id) => (await run('readonly', (s) => s.get(id))) ?? null;
/** True when the strip (or every strip) was removed. */
export const deleteStrip = async (id) => (await run('readwrite', (s) => s.delete(id))) !== null;
export const clearStrips = async () => (await run('readwrite', (s) => s.clear())) !== null;

// ---- collage pages -------------------------------------------------------------------------------------------------

/** Saves a page (insert or replace). Returns true on success. */
export async function putCollage(page) {
  const key = await run('readwrite', (s) => s.put({ ...page, updated: Date.now() }), PAGES);
  if (key == null) return false;
  askToKeep();
  return true;
}
/** Every page, most recently edited first, or null if storage is unavailable. */
export async function listCollages() {
  const all = await run('readonly', (s) => s.getAll(), PAGES);
  if (!all) return (await open()) ? [] : null;
  return all.sort((a, b) => b.updated - a.updated);
}
export const getCollage = async (id) => (await run('readonly', (s) => s.get(id), PAGES)) ?? null;
export const deleteCollage = async (id) => (await run('readwrite', (s) => s.delete(id), PAGES)) !== null;

// ---- boards ------------------------------------------------------------------------------------------------------

/** The booth's board, or an empty one ({ id, pieces: [] }, no `updated`). Null if storage is unavailable. */
export async function getBoard(id) {
  const rec = await run('readonly', (s) => s.get(id), BOARDS);
  if (rec === null && !(await open())) return null;
  return rec ?? { id, pieces: [] };
}
export const putBoard = async (board) => (await run('readwrite', (s) => s.put({ ...board, updated: Date.now() }), BOARDS)) !== null;
export { newId };
