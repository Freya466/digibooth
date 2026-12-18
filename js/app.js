import { initThemes } from './themes.js';
import { defineRoute, startRouter, go } from './router.js';
import { landingMode } from './device.js';

defineRoute('landing', () => import('./screens/landing.js'));
defineRoute('camera', () => import('./screens/camera.js'));
defineRoute('gallery', () => import('./screens/gallery.js'));
defineRoute('collage', () => import('./screens/collage.js'));

async function boot() {
  const app = document.getElementById('app');
  try {
    await initThemes();
    await startRouter(app, { go, mode: landingMode() });
  } catch (err) {
    console.error(err);
    app.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'boot';
    p.textContent = 'Digibooth could not start. Please check your connection and reload.';
    app.append(p);
  }
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => {
    // updateViaCache 'none': the update check always reaches GitHub. When a new version takes over a page that an
    // older one served, reload once so the page runs the new code at once (otherwise only after the next visit).
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true; location.reload();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch((err) => console.warn('Offline support unavailable', err));
  });
}

boot();
