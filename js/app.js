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
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Offline support unavailable', err));
  });
}

boot();
