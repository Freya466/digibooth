// The gallery's storage: printed strips kept in this browser (IndexedDB), never sent anywhere.
// Each record: { id, created, theme, layout, filter, blob (the full print, JPEG), thumb (a small JPEG) }.
// Every function fails softly: if storage is unavailable (private browsing, quota), callers get null / [].

const DB = 'digibooth-gallery';
const STORE = 'strips';
const THUMB_W = 360;

let dbPromise = null;

function open() {
  if (!('indexedDB' in globalThis)) return Promise.resolve(null);
  dbPromise ??= new Promise((resolve) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: 'id' });
      store.createIndex('created', 'created');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const db = await open();
  if (!db) return null;
  return new Promise((resolve) => {
    let out;
    const tx = db.transaction(STORE, mode);
    try { out = fn(tx.objectStore(STORE)); } catch { resolve(null); return; }
    tx.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
    tx.onerror = () => resolve(null);
    tx.onabort = () => resolve(null);
  });
}

async function makeThumb(blob) {
  try {
    const bmp = await createImageBitmap(blob);
    const w = Math.min(THUMB_W, bmp.width), h = Math.round((bmp.height * w) / bmp.width);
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
