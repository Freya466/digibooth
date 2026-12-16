// Camera screen. Phase 0: a camera check – mirrored live preview, front/back
// flip, and clear messages when the camera is unavailable. Phase 1 adds the
// countdown, burst, filters and strip.

import { h } from '../ui.js';

const MESSAGES = {
  NotAllowedError: 'Camera access was blocked. Allow the camera for this site in your browser settings, then try again.',
  NotFoundError: 'No camera was found on this device.',
  NotReadableError: 'The camera is being used by another app. Close it and try again.',
  OverconstrainedError: 'This camera is not available. Try flipping to the other camera.',
  insecure: 'The camera only works over HTTPS. Open Digibooth from its https:// address.',
  unsupported: 'This browser cannot use the camera.',
};

export function mount(root, ctx) {
  let facing = 'user';
  let stream = null;
  let alive = true;
  let attempt = 0; // Ignores a slow camera start that a newer flip replaced.

  const video = h('video.preview', { playsinline: true, muted: true, autoplay: true });
  // iOS needs these as attributes, not only properties.
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');

  const status = h('p.camera-status', { role: 'status' }, 'Starting camera…');
  const flip = h('button.tag', { type: 'button', onclick: () => { facing = facing === 'user' ? 'environment' : 'user'; start(); } },
    h('span.tag-face', 'Flip camera'));

  root.append(
    h('header.topbar',
      h('button.back', { type: 'button', onclick: () => ctx.go('landing'), 'aria-label': 'Back to booth' }, '‹ Back'),
      h('h1.wordmark', 'Digibooth')),
    h('section.viewfinder', video, status),
    h('div.hotspots', flip),
  );

  function stop() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  }

  async function start() {
    const mine = ++attempt;
    stop();
    status.hidden = false;
    status.textContent = 'Starting camera…';
    if (!window.isSecureContext) return fail('insecure');
    if (!navigator.mediaDevices?.getUserMedia) return fail('unsupported');
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      if (!alive || mine !== attempt) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s;
      video.srcObject = s;
      // Mirror the front camera, like a mirror. Saved photos will match this.
      video.classList.toggle('mirrored', facing === 'user');
      await video.play().catch(() => {});
      status.hidden = true;
    } catch (err) {
      if (mine === attempt) fail(err?.name);
    }
  }

  function fail(code) {
    if (!alive) return;
    status.hidden = false;
    status.textContent = MESSAGES[code] ?? 'The camera could not start. Please try again.';
  }

  start();

  return () => {
    alive = false;
    stop();
    video.srcObject = null;
  };
}
