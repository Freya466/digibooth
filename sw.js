// Offline support. Bump VERSION on every release so installed apps update.
//  - App code and data (HTML, JS, CSS, JSON) live in a cache per version. They are served from it at once and
//    refreshed from GitHub in the background. A release changes sw.js, so the browser installs the new version,
//    which fetches its code fresh; js/app.js then reloads the page once.
//  - Media (images, fonts, audio) live in one cache kept across versions, served cache first. When a new version
//    activates, every saved file is checked against GitHub with a conditional request (cheap when unchanged) and
//    only the files that changed are downloaded again, before the new version takes over the page.

const VERSION = 'v1.5.18';
const CACHE = `digibooth-${VERSION}`;
const MEDIA = 'digibooth-media';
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

const isMedia = (url) => /\.(png|jpe?g|webp|avif|gif|svg|woff2?|mp3|m4a|ogg|wav|glb|ktx2)$/i.test(url.pathname);

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache (GitHub Pages lets it keep files ~10 min), so a new version
  // never installs stale copies of its own files. Shell media already saved is kept (checked on activate).
  event.waitUntil((async () => {
    const code = SHELL.filter((u) => !isMedia(new URL(u, location.href)));
    const media = SHELL.filter((u) => isMedia(new URL(u, location.href)));
    const [cache, mediaCache] = await Promise.all([caches.open(CACHE), caches.open(MEDIA)]);
    const missing = [];
    for (const u of media) if (!(await mediaCache.match(u))) missing.push(u);
    await Promise.all([
      cache.addAll(code.map((u) => new Request(u, { cache: 'reload' }))),
      mediaCache.addAll(missing.map((u) => new Request(u, { cache: 'reload' }))),
    ]);
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('digibooth-') && k !== CACHE && k !== MEDIA).map((k) => caches.delete(k)));
    await refreshMedia();   // before claiming, so the reload that follows already sees changed pictures
    await self.clients.claim();
  })());
});

// Checks every saved media file against GitHub and replaces only those that changed (or drops removed ones).
async function refreshMedia() {
  const cache = await caches.open(MEDIA);
  const queue = await cache.keys();
  const worker = async () => {
    for (let req = queue.shift(); req; req = queue.shift()) {
      try {
        const old = await cache.match(req);
        const headers = {};
        const etag = old?.headers.get('ETag'), modified = old?.headers.get('Last-Modified');
        if (etag) headers['If-None-Match'] = etag;
        if (modified) headers['If-Modified-Since'] = modified;
        const res = await withTimeout(fetch(req.url, { cache: 'no-store', headers }), 8000);
        if (res.status === 304) continue;
        if (res.ok) await cache.put(req, res);
        else if (res.status === 404) await cache.delete(req);
      } catch { /* offline or slow: keep the saved copy */ }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith(isMedia(url) ? cacheFirst(request) : codeFromCache(event, request));
});

async function cacheFirst(request) {
  const cache = await caches.open(MEDIA);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request, { cache: 'no-cache' });   // never a minutes-old copy from the HTTP cache
  if (response.status === 200) cache.put(request, response.clone());
  return response;
}

// Saved copy at once, refreshed in the background (no-cache: ask GitHub, never the ~10 min HTTP cache).
async function codeFromCache(event, request) {
  const cache = await caches.open(CACHE);
  const navigate = request.mode === 'navigate';
  const fresh = fetch(new Request(request, { cache: 'no-cache' })).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  const cached = await cache.match(request, { ignoreSearch: navigate });
  if (cached) {
    event.waitUntil(fresh.catch(() => {}));
    return cached;
  }
  try {
    return await withTimeout(fresh, NETWORK_TIMEOUT_MS * 4);
  } catch {
    if (navigate) return (await cache.match('index.html')) ?? Response.error();
    return Response.error();
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}
