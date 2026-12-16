// Theme loader: reads theme packs from themes/ and applies them to the page.
// The engine never branches on a theme id; everything comes from theme.json.

import { load, save } from './store.js';

const cache = new Map();
let order = [];
let current = null;
const listeners = new Set();

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  return res.json();
}

export async function initThemes() {
  ({ themes: order } = await fetchJSON('themes/index.json'));
  const saved = load('theme', null);
  await setTheme(order.includes(saved) ? saved : order[0]);
}

export async function getTheme(id) {
  if (!cache.has(id)) {
    const theme = await fetchJSON(`themes/${id}/theme.json`);
    theme.base = `themes/${id}/`; // asset paths in theme.json are relative to this
    cache.set(id, theme);
  }
  return cache.get(id);
}

export async function setTheme(id) {
  const theme = await getTheme(id);
  current = theme;
  applyTheme(theme);
  save('theme', id);
  listeners.forEach((fn) => fn(theme));
  return theme;
}

// Step through themes in index.json order (wraps around).
export function stepTheme(direction) {
  const i = order.indexOf(current.id);
  const next = order[(i + direction + order.length) % order.length];
  return setTheme(next);
}

export const currentTheme = () => current;
export const themeCount = () => order.length;
export const themePosition = () => order.indexOf(current?.id);

export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  for (const [name, value] of Object.entries(theme.colors ?? {})) {
    root.style.setProperty(`--c-${name}`, value);
  }
  for (const [name, value] of Object.entries(theme.fonts ?? {})) {
    root.style.setProperty(`--f-${name}`, value);
  }
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme.colors?.bg ?? '#ffffff');
}
