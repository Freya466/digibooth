// Offline support. Bump VERSION on every release so installed apps update.
//  - App code and data (HTML, JS, CSS, JSON): network first, cache as fallback,
//    so online users always get the newest version.
//  - Media (images, fonts, audio): cache first, since those files are
//    renamed rather than edited. Landing stills and the 3D files (only some
//    devices need them) are cached the first time they are used.

const VERSION = 'v1.5.15';
const CACHE = `digibooth-${VERSION}`;
const NETWORK_TIMEOUT_MS = 3000;

const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/base.css',
  'css/booth.css',
  'css/landing.css',
  'css/gallery.css',
  'css/collage.css',
  'core/filters/index.json',
  'core/fonts/pinyon-script-normal.woff2',
  'js/app.js',
  'js/router.js',
  'js/themes.js',
  'js/device.js',
  'js/sound.js',
  'js/store.js',
  'js/ui.js',
  'js/strip.js',
  'js/decor.js',
  'js/save.js',
  'js/filters/engine.js',
  'js/filters/registry.js',
  'js/screens/landing.js',
  'js/picker.js',
  'js/screens/gallery.js', 'js/screens/gallery-board.js', 'js/board.js',
  'js/gallery-store.js',
  'js/screens/collage.js',
  'js/collage/render.js',
  'js/collage/paint.js',
  'js/booth/stage2d.js',
  'js/booth/tags.js',
  'js/paper/stage.js',
  'js/paper/harness.js',
  'js/paper/bake.js',
  'js/screens/camera.js',
  'themes/index.json',
  'themes/editorial/theme.json',
  'themes/editorial/paper.js',
  'themes/editorial/decor.js',
  'themes/editorial/collage.js',
  'themes/editorial/collage/pieces.js',
  'themes/editorial/fonts/bodoni-moda-normal.woff2',
  'themes/editorial/fonts/bodoni-moda-italic.woff2',
  'core/fonts/archivo-normal.woff2',
  'themes/y2k/theme.json',
  'themes/y2k/theme.css',
  'themes/y2k/paper.js',
  'themes/y2k/decor.js',
  'themes/y2k/collage.js',
  'themes/y2k/collage/pieces.js',
  'themes/y2k/fonts/fredoka.woff2',
  'themes/y2k/fonts/vt323.woff2',
  'themes/retro/theme.json',
  'themes/retro/theme.css',
  'themes/retro/paper.js',
  'themes/retro/decor.js',
  'themes/retro/collage.js',
  'themes/retro/collage/pieces.js',
  'themes/retro/fonts/fraunces-normal.woff2',
  'themes/retro/fonts/fraunces-italic.woff2',
  'themes/artsy/theme.json',
  'themes/artsy/theme.css',
  'themes/artsy/paper.js',
  'themes/artsy/decor.js',
  'themes/artsy/collage.js',
  'themes/artsy/fonts/cormorant-garamond-normal.woff2',
  'themes/artsy/fonts/cormorant-garamond-italic.woff2',
  'themes/artsy/fonts/homemade-apple.woff2',
  'icons/icon-192.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache (GitHub Pages lets it keep files ~10 min), so a new version
  // never installs stale copies of its own files
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('digibooth-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isMedia = (url) => /\.(png|jpe?g|webp|avif|gif|svg|woff2?|mp3|m4a|ogg|wav|glb|ktx2)$/i.test(url.pathname);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith(isMedia(url) ? cacheFirst(request) : networkFirst(request));
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // no-cache: always ask GitHub (a cheap revalidation), never the HTTP cache, so code is never minutes stale
    const response = await withTimeout(fetch(new Request(request, { cache: 'no-cache' })), NETWORK_TIMEOUT_MS);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (cached) return cached;
    if (request.mode === 'navigate') return (await cache.match('index.html')) ?? Response.error();
    return Response.error();
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}
