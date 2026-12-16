// Sound slots. Each theme maps slot names to audio files in theme.json:
//   "sounds": { "shutter": "sounds/shutter.mp3", "countdown": "sounds/countdown.mp3" }
// To change a sound, replace the file (or the path). Missing slots are silent.
// Slots used by the engine: countdown, shutter, print, enter, switch, sticker, save.
//
// Web Audio, not <audio>: sounds start instantly, can overlap, and on iPhone they follow the ring/silent switch.
// The context starts on the first tap or key press (browsers allow sound only after one).

import { load, save } from './store.js';
import { currentTheme, onThemeChange } from './themes.js';
import { h } from './ui.js';

let muted = load('muted', false);
let ctx = null;
const buffers = new Map(); // url -> Promise<AudioBuffer | null>
const toggles = new Set();

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  save('muted', value);
  for (const b of toggles) paintToggle(b);
  if (!muted) unlock();
}

function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // Play alongside other audio and respect the silent switch (Safari 16.4+).
    if (navigator.audioSession) { try { navigator.audioSession.type = 'ambient'; } catch {} }
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  preload(currentTheme());
}

for (const type of ['pointerdown', 'keydown', 'touchend']) {
  addEventListener(type, () => { if (!muted) unlock(); }, { capture: true, passive: true });
}
onThemeChange((theme) => { if (ctx) preload(theme); });

function bufferFor(url) {
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
      .then((data) => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)))
      .catch(() => null));
  }
  return buffers.get(url);
}

export function preload(theme) {
  if (!ctx || !theme?.sounds) return;
  for (const file of Object.values(theme.sounds)) bufferFor(theme.base + file);
}

// Plays a slot of the current theme (or of `theme`, e.g. the outgoing one while switching).
export async function play(slot, { theme = currentTheme(), volume = 1 } = {}) {
  const file = theme?.sounds?.[slot];
  if (muted || !file) return;
  unlock();
  if (!ctx) return;
  const buffer = await bufferFor(theme.base + file);
  if (!buffer || muted) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(gain).connect(ctx.destination);
  src.start();
}

// A speaker button that turns every sound on or off (remembered on this device).
export function soundToggle(className = '') {
  const b = h(`button.sound-toggle${className ? '.' + className : ''}`, { type: 'button', onclick: () => setMuted(!muted) });
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path class="sp" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>
    <path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>
    <path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;
  toggles.add(b);
  paintToggle(b);
  return b;
}

// Call when the button leaves the page.
export function dropToggle(b) { toggles.delete(b); }

function paintToggle(b) {
  b.setAttribute('aria-pressed', String(!muted));
  b.setAttribute('aria-label', muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off');
  b.title = muted ? 'Sound off' : 'Sound on';
  b.dataset.muted = String(muted);
}
