// Filter list for a theme: the theme's own filters first, then the core
// filters every theme shares. IDs are namespaced: "core/sepia", "y2k/ccd-flash".

let coreFilters = null;
const luts = new Map();

async function loadCore() {
  if (!coreFilters) {
    const res = await fetch('core/filters/index.json');
    if (!res.ok) throw new Error('Could not load the filters');
    const { filters } = await res.json();
    coreFilters = filters.map((f) => ({ ...f, id: `core/${f.id}`, base: 'core/filters/', themed: false }));
  }
  return coreFilters;
}

export async function filtersFor(theme) {
  const core = await loadCore();
  const themed = (theme.filters ?? []).map((f) => ({ ...f, id: `${theme.id}/${f.id}`, base: theme.base, themed: true }));
  return [...themed, ...core];
}

// Loads a filter's LUT image (if it has one). Resolves to null otherwise.
export function lutFor(filter) {
  if (!filter?.lut) return Promise.resolve(null);
  const url = filter.base + filter.lut;
  if (!luts.has(url)) {
    luts.set(url, new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Could not load ${url}`));
      img.src = url;
    }));
  }
  return luts.get(url);
}
