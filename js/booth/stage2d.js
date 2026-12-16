// Image-based landing for phones ('2.5d') and the fallback ('still').
// The images are rendered from the same paper scene (tools/bake-paper.mjs).
//   2.5d:  room and booth as separate layers that drift apart as you move
//          your finger or mouse, so the booth looks like it stands in the room.
//   still: one sharp image, no motion.
// Hotspot tags sit at the positions saved in landing/hotspots.json. The doorway (its box in hotspots.json, "door")
// is the way in: a button over it glows softly as a hint; a tap cross-fades to the prebaked curtain-open picture
// (<orientation>-booth-open / -full-open) and zooms toward the doorway.

import { keepInside } from './tags.js';

const SIZES = { landscape: [2880, 1620], portrait: [1290, 2300] };
const DRIFT = { bg: 10, booth: 22 }; // max px each layer moves

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

export async function mountStage2D(container, theme, { mode, tags, door = null }) {
  const dir = theme.base + theme.landing.stills;
  const positions = await (await fetch(`${dir}hotspots.json`)).json();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parallax = mode === '2.5d' && !reduced;

  const frame = document.createElement('div');
  frame.className = 'stage-frame';
  const tagLayer = document.createElement('div');
  tagLayer.className = 'stage-tags';
  container.prepend(frame);
  container.append(tagLayer);
  tagLayer.append(...tags.map((t) => t.el));
  if (door) tagLayer.append(door);
  let hintTimer = 0;

  let orientation = null;
  let layers = [];
  let alive = true;

  async function build() {
    const rect = container.getBoundingClientRect();
    const next = rect.width < rect.height ? 'portrait' : 'landscape';
    if (next === orientation) return layout();
    orientation = next;
    const names = parallax ? ['bg', 'booth'] : ['full'];
    const imgs = await Promise.all(names.map((n) => loadImage(`${dir}${orientation}-${n}.webp`)));
    if (!alive || orientation !== next) return;
    frame.replaceChildren();
    layers = imgs.map((img, i) => {
      img.className = 'stage-layer';
      img.alt = '';
      img.dataset.layer = names[i];
      frame.append(img);
      return { el: img, drift: DRIFT[names[i]] ?? 0 };
    });
    frame.classList.add('ready');
    layout();
    // the curtain-open picture, fetched once the room is showing
    const open = names.includes('booth') ? 'booth' : 'full';
    loadImage(`${dir}${orientation}-${open}-open.webp`).then((img) => {
      if (!alive || orientation !== next) return;
      img.className = 'stage-layer stage-open';
      img.alt = '';
      const host = layers.find((l) => l.el.dataset.layer === open);
      if (host) { img.dataset.layer = `${open}-open`; host.el.after(img); host.open = img; }
    }).catch(() => {});
    if (door && !reduced) {
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => door.classList.add('hint'), 1400);
    }
  }

  // Scale the image to cover the stage (like object-fit: cover), keeping
  // the tags locked to the same spots on the image.
  let box = { left: 0, top: 0, width: 0, height: 0 };
  function layout() {
    const rect = container.getBoundingClientRect();
    const [iw, ih] = SIZES[orientation];
    const scale = Math.max(rect.width / iw, rect.height / ih) * (parallax ? 1.04 : 1);
    box = { width: iw * scale, height: ih * scale };
    box.left = (rect.width - box.width) / 2;
    box.top = (rect.height - box.height) / 2;
    Object.assign(frame.style, { width: `${box.width}px`, height: `${box.height}px`, left: `${box.left}px`, top: `${box.top}px` });
    placeTags(0, 0);
  }

  function placeTags(dx, dy) {
    const rect = container.getBoundingClientRect();
    const d = positions[orientation]?.door;
    if (door && d) {
      Object.assign(door.style, {
        left: `${box.left + d[0] * box.width + dx}px`, top: `${box.top + d[1] * box.height + dy}px`,
        width: `${(d[2] - d[0]) * box.width}px`, height: `${(d[3] - d[1]) * box.height}px`,
      });
    }
    for (const { spot, el } of tags) {
      const pos = positions[orientation]?.[spot.id];
      if (!pos) continue;
      el.style.left = `${box.left + pos[0] * box.width + dx}px`;
      el.style.top = `${box.top + pos[1] * box.height + dy}px`;
      el.style.visibility = pos[0] < 0 || pos[0] > 1 || pos[1] < 0 || pos[1] > 1 ? 'hidden' : '';
      keepInside(el, rect);
    }
  }

  // ---- Parallax ---------------------------------------------------------
  let target = { x: 0, y: 0 };
  let current = { x: 0, y: 0 };
  let frameId = 0;
  const start = performance.now();
  function onPointer(e) {
    const rect = container.getBoundingClientRect();
    target = {
      x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
    };
  }
  function tick(now) {
    if (!alive) return;
    const idle = (now - start) / 1000;
    const goalX = target.x + Math.sin(idle * 0.35) * 0.25;
    const goalY = target.y + Math.cos(idle * 0.27) * 0.15;
    current.x += (goalX - current.x) * 0.06;
    current.y += (goalY - current.y) * 0.06;
    for (const l of layers) {
      const t = `translate3d(${-current.x * l.drift}px, ${-current.y * l.drift * 0.5}px, 0)`;
      l.el.style.transform = t;
      if (l.open) l.open.style.transform = t;
    }
    // Tags ride with the booth layer.
    placeTags(-current.x * DRIFT.booth, -current.y * DRIFT.booth * 0.5);
    frameId = requestAnimationFrame(tick);
  }
  if (parallax) {
    container.addEventListener('pointermove', onPointer);
    container.addEventListener('pointerleave', () => { target = { x: 0, y: 0 }; });
  }

  const observer = new ResizeObserver(() => build());
  observer.observe(container);
  await build();
  if (parallax) frameId = requestAnimationFrame(tick);

  return {
    playEnter() {
      door?.classList.remove('hint');
      for (const l of layers) l.open?.classList.add('shown');   // the curtain is drawn
      if (reduced) return new Promise((r) => setTimeout(r, 250));
      const d = positions[orientation]?.door;
      if (d) frame.style.transformOrigin = `${((d[0] + d[2]) / 2) * 100}% ${((d[1] + d[3]) / 2) * 100}%`;
      setTimeout(() => frame.classList.add('entering'), 180);
      return new Promise((r) => setTimeout(r, 700));
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(hintTimer);
      observer.disconnect();
      container.removeEventListener('pointermove', onPointer);
      frame.remove();
      tagLayer.remove();
    },
  };
}
