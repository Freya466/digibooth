// Landing: the themed room with the booth as the hero, a pop-up paper diorama.
//   Live paper scene on large screens, 2.5D layered images of the same scene on phones, one image as fallback.
// Hotspot tags (printed, with thickness) are the same elements in every mode.
// The way in is the booth's curtain (theme.entrance): an invisible doorway button and a caption under the booth.

import { h } from '../ui.js';
import { save } from '../store.js';
import { currentTheme, stepTheme, setTheme, peekTheme, themeCount, onThemeChange } from '../themes.js';
import { openThemePicker } from '../picker.js';
import { play, soundToggle, dropToggle } from '../sound.js';

export function mount(root, ctx) {
  let stage = null;
  let token = 0;
  let leaving = false;

  const issue = h('p.mast-issue');
  const navSoon = h('div.mast-nav');
  const enterNav = h('button.mast-link.mast-enter', { type: 'button', onclick: () => enter() }, 'Enter booth');
  const sound = soundToggle();
  const themesNav = h('button.mast-link.mast-themes', { type: 'button', 'aria-haspopup': 'dialog', onclick: () => openThemePicker({ onPick: (id) => switchTo(id) }) }, 'Themes');
  const masthead = h('header.mast',
    h('h1.mast-title', 'Digibooth'),
    issue,
    h('nav.mast-actions', { 'aria-label': 'Booth' }, navSoon, themesNav, sound, enterNav));

  const hero = h('section.hero', { 'aria-label': 'Photobooth' });
  const caption = h('p.hero-caption');
  const curlName = h('span.curl-name');
  const curlLabel = h('span.curl-label');
  const curl = h('button.curl', { type: 'button', onclick: () => turnPage() }, curlLabel, curlName);
  const fallback = h('p.hero-loading', 'Setting up the booth…');

  root.append(masthead, hero);

  async function enter(spot) {
    if (leaving) return;
    leaving = true;
    if (spot?.filter) save('filter', spot.filter);
    play('enter');
    try { await stage?.playEnter(); } catch {}
    ctx.go(spot?.action ?? 'camera');
  }

  function makeTags(theme) {
    return (theme.hotspots ?? [])
      .filter((spot) => spot.place !== 'nav')
      .map((spot) => {
        const el = spot.soon
          ? h('button.tag.hotspot', { type: 'button', disabled: true, dataset: { hotspot: spot.id } },
            h('span.tag-face', spot.label, h('small.tag-soon', 'Coming soon')))
          : h('button.tag.hotspot', { type: 'button', dataset: { hotspot: spot.id, kind: spot.sub ? 'callout' : 'main' }, onclick: () => enter(spot) },
            h('span.tag-face', spot.sub ? h('small.tag-sub', spot.sub) : null, spot.label));
        return { spot, el };
      });
  }

  // The entrance: a caption pinned under the booth, and a doorway button for keyboards, screen readers and the
  // image modes (the live scene also takes taps on the booth itself).
  function makeEntrance(theme) {
    const e = theme.entrance;
    if (!e) return { items: [], door: null };
    const caption = h('p.entrance-caption', e.caption ?? '');
    const door = h('button.door-button', { type: 'button', 'aria-label': e.label ?? 'Enter the booth', onclick: () => enter() });
    const items = e.captionAnchor ? [{ spot: { id: 'caption', anchor: e.captionAnchor, anchorPortrait: e.captionAnchorPortrait }, el: caption }] : [];
    return { items, door };
  }

  async function mountStage(theme, tags) {
    const entrance = makeEntrance(theme);
    tags = [...tags, ...entrance.items];
    const door = entrance.door;
    if (!theme.landing?.paper) return mountPlaceholder(theme, tags);
    if (ctx.mode === '3d') {
      try {
        const { mountPaperStage } = await import('../paper/stage.js');
        return await mountPaperStage(hero, theme, { tags, door, onHotspot: (id) => enter(theme.hotspots.find((s) => s.id === id)) });
      } catch (err) {
        console.warn('Paper scene unavailable, using the still image', err);
      }
    }
    const { mountStage2D } = await import('../booth/stage2d.js');
    return mountStage2D(hero, theme, { mode: ctx.mode === '3d' ? 'still' : ctx.mode, tags, door });
  }

  // Themes without a booth scene yet get a simple drawn booth.
  function mountPlaceholder(theme, tags) {
    const el = h('div.booth-placeholder', { 'aria-hidden': 'true' },
      h('div.booth-sign', 'PHOTOS'),
      h('div.booth-body', h('div.booth-curtain'), h('div.booth-slot')));
    const row = h('div.placeholder-tags', tags.map((t) => t.el));
    const wrap = h('div.placeholder-stage', el, row);
    hero.prepend(wrap);
    return { playEnter: () => Promise.resolve(), dispose: () => wrap.remove() };
  }

  async function render(theme) {
    const mine = ++token;
    stage?.dispose();
    stage = null;
    root.dataset.theme = theme.id;
    issue.textContent = [theme.landing?.issue, theme.name].filter(Boolean).join(', ');
    caption.textContent = theme.tagline ?? '';
    navSoon.replaceChildren(...(theme.hotspots ?? []).filter((s) => s.place === 'nav').map((s) => (s.route
      ? h('a.mast-link', { href: `#/${s.route}` }, s.label)
      : h('span.mast-soon', { title: 'Coming soon' }, s.label, h('small', 'Soon')))));
    curl.classList.remove('turning');
    curl.dataset.style = theme.switcher?.style ?? 'button';
    curl.hidden = themeCount() < 2;
    themesNav.hidden = themeCount() < 2;
    curlLabel.textContent = theme.switcher?.label ?? 'Next booth';
    peekTheme(1).then((next) => { if (mine === token) curlName.textContent = next.name; });

    hero.replaceChildren(fallback, caption, curl);
    hero.dataset.mode = theme.landing?.paper ? ctx.mode : 'placeholder';
    const tags = makeTags(theme);
    try {
      const s = await mountStage(theme, tags);
      if (mine !== token) { s.dispose(); return; }
      stage = s;
      fallback.remove();
    } catch (err) {
      console.error(err);
      if (mine === token) fallback.textContent = 'The booth could not load. Tap Enter booth to start taking photos.';
    }
  }

  // The outgoing theme's switcher style marks the hero while the theme changes, so a theme's stylesheet can
  // animate the change (e.g. a channel-change flash), whichever theme comes next.
  let switchTimer = 0;
  async function turnPage(dir = 1) { return switchTo(null, dir); }

  // Changes theme, to `id` (from the picker) or a step in `dir` (the switcher, arrow keys).
  async function switchTo(id, dir = 1) {
    if (leaving || id === currentTheme()?.id) return;
    curl.classList.add('turning');
    play('switch');   // the outgoing theme's sound
    hero.dataset.switching = curl.dataset.style;
    clearTimeout(switchTimer);
    switchTimer = setTimeout(() => delete hero.dataset.switching, 900);
    await (id ? setTheme(id) : stepTheme(dir));
  }

  const stop = onThemeChange((theme) => render(theme));
  const onKey = (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.target.closest('.paper-stage')) return;   // the focused scene uses the arrows to look around
    if (e.key === 'ArrowRight') turnPage(1);
    if (e.key === 'ArrowLeft') turnPage(-1);
  };
  addEventListener('keydown', onKey);
  render(currentTheme());

  return () => {
    token++;
    stop();
    removeEventListener('keydown', onKey);
    clearTimeout(switchTimer);
    dropToggle(sound);
    stage?.dispose();
  };
}
