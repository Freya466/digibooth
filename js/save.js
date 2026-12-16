// Saving: on phones and tablets, open the share sheet so "Save Image" puts the
// strip in Photos. On computers, download the file.

const touchDevice = () => matchMedia('(pointer: coarse)').matches;

export function canShareImage(blob) {
  if (!touchDevice() || typeof navigator.canShare !== 'function') return false;
  return navigator.canShare({ files: [new File([blob], 'digibooth.jpg', { type: blob.type })] });
}

// Call directly from a tap handler: the share sheet needs a fresh user gesture,
// so the blob must already exist.
export async function saveImage(blob, filename) {
  if (canShareImage(blob)) {
    try {
      await navigator.share({ files: [new File([blob], filename, { type: blob.type })] });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
      // Fall through to a download if sharing failed for another reason.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'downloaded';
}

export function stripFilename(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `digibooth-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}.jpg`;
}
