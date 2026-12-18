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
  const saved = new URLSearchParams(location.search).get('theme') || load('theme', null);   // ?theme=<id> opens that booth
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

// The theme `direction` steps away (for "Turn the page to …" labels).
export function peekTheme(direction) {
  const i = order.indexOf(current.id);
  return getTheme(order[(i + direction + order.length) % order.length]);
}

export const currentTheme = () => current;
export const themeIds = () => [...order];
export const themeCount = () => order.length;
export const themePosition = () => order.indexOf(current?.id);

export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const loadedFonts = new Set();

// Registers a theme's self-hosted fonts. They load in the background; the
// CSS fallbacks show until they arrive.
export function loadThemeFonts(theme) {
  if (!('FontFace' in window)) return;
  for (const f of theme.fontFiles ?? []) {
    const url = theme.base + f.file;
    if (loadedFonts.has(url)) continue;
    loadedFonts.add(url);
    const face = new FontFace(f.family, `url(${url}) format('woff2')`, {
      style: f.style ?? 'normal',
      weight: f.weight ?? '400',
      stretch: f.stretch ?? '100%',
      display: 'swap',
    });
    document.fonts.add(face);
    face.load().catch((err) => console.warn(`Font ${f.family} did not load`, err));
  }
}

// A theme may add its own stylesheet (theme.json "stylesheet"). Its rules are scoped by the theme
// (html[data-theme="<id>"]) or by data the theme sets (e.g. the switcher's data-style), so sheets stay
// loaded once added and themes can't leak into each other.
function loadThemeStyles(theme) {
  if (!theme.stylesheet || document.querySelector(`link[data-theme-css="${theme.id}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = theme.base + theme.stylesheet;
  link.dataset.themeCss = theme.id;
  document.head.append(link);
}

function applyTheme(theme) {
  loadThemeFonts(theme);
  loadThemeStyles(theme);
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
