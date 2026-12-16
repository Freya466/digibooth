// The theme picker: a panel listing every theme (themes/index.json order) with a small picture of its landing,
// opened from the masthead's "Themes" link. It takes the current theme's colours and fonts.

import { h } from './ui.js';
import { getTheme, themeIds, currentTheme } from './themes.js';

export async function openThemePicker({ onPick }) {
  const themes = await Promise.all(themeIds().map(getTheme));
  const current = currentTheme()?.id;
  const close = () => dialog.close();
  const cards = themes.map((t) => h('li',
    h('button.picker-card', {
      type: 'button',
      'aria-current': t.id === current ? 'true' : null,
      style: `--p-bg: ${t.colors?.bg}; --p-ink: ${t.colors?.ink}; --p-accent: ${t.colors?.accent}`,
      onclick: () => { close(); onPick(t.id); },
    },
    h('span.picker-thumb', t.landing?.stills
      ? h('img', { src: `${t.base}${t.landing.stills}thumb.webp`, alt: '', loading: 'lazy', decoding: 'async', onerror: (e) => e.target.remove() })
      : null),
    h('span.picker-name', t.name),
    h('span.picker-tagline', t.tagline ?? ''),
    t.id === current ? h('span.picker-current', 'Showing now') : null)));
  const dialog = h('dialog.theme-picker', { 'aria-labelledby': 'picker-title' },
    h('div.picker-head',
      h('h2.picker-title', { id: 'picker-title' }, 'Choose a booth'),
      h('button.picker-close', { type: 'button', 'aria-label': 'Close', onclick: close }, '×')),
    h('ul.picker-list', cards));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });   // the backdrop
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('[aria-current="true"]')?.focus();
}
