// Landing screen. Phase 0: placeholder booth + working theme switcher and
// hotspots. Phase 2 replaces the stage with the 3D / 2.5D / still booth.

import { h } from '../ui.js';
import { currentTheme, stepTheme, themeCount, themePosition, onThemeChange } from '../themes.js';

const MODE_LABEL = { '3d': '3D booth', '2.5d': '2.5D booth', still: 'Still booth' };

export function mount(root, ctx) {
  const name = h('h2.switcher-name');
  const tagline = h('p.tagline');
  const dots = h('div.switcher-dots', { 'aria-hidden': 'true' });
  const hotspots = h('div.hotspots');

  const switcher = h('nav.switcher', { 'aria-label': 'Booth theme' },
    h('button.switcher-arrow', { type: 'button', 'aria-label': 'Previous booth', onclick: () => stepTheme(-1) }, '‹'),
    h('div.switcher-label', name, dots),
    h('button.switcher-arrow', { type: 'button', 'aria-label': 'Next booth', onclick: () => stepTheme(1) }, '›'),
  );

  const stage = h('section.stage', { dataset: { mode: ctx.mode } },
    h('div.booth-placeholder', { 'aria-hidden': 'true' },
      h('div.booth-sign', 'PHOTOS'),
      h('div.booth-body', h('div.booth-curtain'), h('div.booth-slot')),
    ),
    h('p.stage-note', `${MODE_LABEL[ctx.mode]} goes here (Phase 2)`),
  );

  root.append(
    h('header.topbar', h('h1.wordmark', 'Digibooth')),
    switcher,
    tagline,
    stage,
    hotspots,
    h('footer.privacy', 'Your photos stay on this device. Nothing is uploaded.'),
  );

  function render(theme) {
    name.textContent = theme.name;
    tagline.textContent = theme.tagline ?? '';
    dots.replaceChildren(...Array.from({ length: themeCount() }, (_, i) =>
      h('span.dot', { dataset: { active: String(i === themePosition()) } })));
    hotspots.replaceChildren(...(theme.hotspots ?? []).map((spot) => spot.soon
      ? h('button.tag', { type: 'button', disabled: true, dataset: { hotspot: spot.id, soon: 'true' } },
        h('span.tag-face', spot.label, h('small.tag-soon', 'Coming soon')))
      : h('button.tag', { type: 'button', dataset: { hotspot: spot.id }, onclick: () => ctx.go(spot.action) },
        h('span.tag-face', spot.label))));
  }

  render(currentTheme());
  return onThemeChange(render);
}
