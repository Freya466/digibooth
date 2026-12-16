// Sound slots. Each theme maps slot names to audio files in theme.json:
//   "sounds": { "shutter": "sounds/shutter.mp3", "countdown": "sounds/beep.mp3" }
// To change a sound, replace the file (or the path). Missing slots are silent.

import { load, save } from './store.js';
import { currentTheme } from './themes.js';

let muted = load('muted', false);
const buffers = new Map(); // url -> HTMLAudioElement

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  save('muted', value);
}

export function play(slot) {
  const theme = currentTheme();
  const file = theme?.sounds?.[slot];
  if (muted || !file) return;
  const url = theme.base + file;
  let audio = buffers.get(url);
  if (!audio) {
    audio = new Audio(url);
    audio.preload = 'auto';
    buffers.set(url, audio);
  }
  audio.currentTime = 0;
  audio.play().catch(() => {}); // Autoplay rules can block sound before a tap.
}
