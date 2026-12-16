// Shared by the 3D and image stages.

// Nudges a centred tag so it never hangs off the edge of the stage.
export function keepInside(el, rect, margin = 12) {
  const half = el.offsetWidth / 2;
  const left = parseFloat(el.style.left);
  const clamped = Math.min(Math.max(left, half + margin), rect.width - half - margin);
  if (clamped !== left) el.style.left = `${clamped}px`;
}
