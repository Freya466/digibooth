// Hash router. Each screen module exports mount(root, ctx) and may return an
// unmount() function. Unmount must release heavy resources (camera, WebGL).

const routes = new Map();
let root = null;
let ctx = null;
let unmount = null;
let token = 0;

export function defineRoute(name, loader) {
  routes.set(name, loader);
}

export function go(name) {
  location.hash = name === 'landing' ? '#/' : `#/${name}`;
}

function currentRoute() {
  const name = location.hash.replace(/^#\/?/, '').split('?')[0];
  return routes.has(name) ? name : 'landing';
}

async function render() {
  const mine = ++token;
  const name = currentRoute();
  const module = await routes.get(name)();
  if (mine !== token) return; // A newer navigation started while loading.

  try {
    unmount?.();
  } catch (err) {
    console.error('Screen cleanup failed', err);
  }
  unmount = null;

  root.replaceChildren();
  root.dataset.screen = name;
  const cleanup = await module.mount(root, ctx);
  if (mine === token) unmount = typeof cleanup === 'function' ? cleanup : null;
  else cleanup?.();
}

export function startRouter(rootElement, context) {
  root = rootElement;
  ctx = context;
  addEventListener('hashchange', render);
  return render();
}
