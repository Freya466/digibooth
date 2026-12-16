// Small wrapper around localStorage that never throws
// (storage can be unavailable in private browsing or when full).

const PREFIX = 'digibooth:';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Not fatal: the preference just won't be remembered.
  }
}
