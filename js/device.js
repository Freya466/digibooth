// Decides how the landing page renders the booth.
//   '3d'    – interactive Three.js booth (large screens with WebGL)
//   '2.5d'  – textured, layered landing that looks 3D (phones)
//   'still' – sharp high-resolution image (no WebGL or reduced motion)
// The choice is made by screen size and capability, never by device type.

const MIN_SHORT_SIDE_FOR_3D = 700; // CSS px, of the screen. iPads and laptops pass; phones don't.
const MIN_WINDOW_FOR_3D = 480;     // CSS px, of the window: a narrow Slide Over / split view panel gets the phone landing.

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function landingMode() {
  const forced = new URLSearchParams(location.search).get('mode');
  if (['3d', '2.5d', 'still'].includes(forced)) return forced;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!hasWebGL() || reducedMotion) return 'still';

  // Measure the screen, not the window: on an iPad held sideways, Safari's address and tab bars take the window's
  // short side below 700 px, which used to drop iPads to the phone landing (no turning the view).
  const screenShort = Math.min(screen.width, screen.height);
  const windowShort = Math.min(innerWidth, innerHeight);
  return screenShort >= MIN_SHORT_SIDE_FOR_3D && windowShort >= MIN_WINDOW_FOR_3D ? '3d' : '2.5d';
}

export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export const canShareFiles = () =>
  typeof navigator.canShare === 'function' &&
  navigator.canShare({ files: [new File([''], 'test.png', { type: 'image/png' })] });
