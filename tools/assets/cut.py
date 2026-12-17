# Asset clean-up helpers for the owner's collage images (pip install opencv-python-headless pillow numpy).
# The raw images are NOT in the repo: put them in a working folder as raw/00.jpg … raw/96.jpg (the order of the
# owner's Drive folder "digibooth assets") and raw/100.jpg … raw/161.jpg (its "scrapbook" folder, A Little Artsy), and run the scripts from that folder:
#   python3 tools/assets/build.py && python3 tools/assets/emit.py
import cv2, numpy as np, os
from PIL import Image

RAW = os.environ.get('ASSETS_RAW', 'raw')
OUT = os.environ.get('ASSETS_OUT', 'out')


def load(i):
    return np.array(Image.open(f'{RAW}/{i:02d}.jpg').convert('RGB'))


def rgba(img):
    return np.dstack([img, np.full(img.shape[:2], 255, np.uint8)]) if img.shape[2] == 3 else img.copy()


def crop(img, box):
    x0, y0, x1, y1 = box
    return img[y0:y1, x0:x1].copy()


def _near(img, col, tol):
    d = np.abs(img[..., :3].astype(int) - np.array(col)[None, None, :]).max(-1)
    return (d <= tol).astype(np.uint8)


def bg_colour(img):
    h, w = img.shape[:2]
    pts = np.concatenate([img[0, :, :3], img[-1, :, :3], img[:, 0, :3], img[:, -1, :3]])
    return np.median(pts, 0).astype(int)


def cutbg(img, tol=28, col=None, feather=1.2, erode=1):
    """Make the plain background connected to the border transparent."""
    img = rgba(img)
    col = bg_colour(img) if col is None else col
    m = _near(img, col, tol)
    n, lab = cv2.connectedComponents(m, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    bg = np.isin(lab, [b for b in border if b != 0 or m[lab == 0].any()]) & (m == 1)
    a = np.where(bg, 0, 255).astype(np.uint8)
    if erode:
        a = cv2.erode(a, np.ones((3, 3), np.uint8), iterations=erode)
    if feather:
        a = cv2.GaussianBlur(a, (0, 0), feather)
    img[..., 3] = np.minimum(img[..., 3], a)
    return img


def window(img, seed, tol=24, feather=0.8, grow=0, shape=None):
    """Clear the screen area that contains `seed` (x, y). Returns (img, box).
    shape='rect' clears the region's bounding box instead (for screens with glare or text)."""
    img = rgba(img)
    x, y = seed
    col = img[y, x, :3].astype(int)
    m = _near(img, col, tol)
    n, lab = cv2.connectedComponents(m, connectivity=4)
    reg = (lab == lab[y, x]).astype(np.uint8)
    if grow:
        reg = cv2.dilate(reg, np.ones((3, 3), np.uint8), iterations=grow)
    ys, xs = np.nonzero(reg)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    if shape == 'rect':
        reg = np.zeros_like(reg); reg[box[1]:box[3], box[0]:box[2]] = 1
    elif shape == 'hull':
        pts = cv2.findNonZero(reg); hull = cv2.convexHull(pts)
        reg = np.zeros_like(reg); cv2.fillPoly(reg, [hull.reshape(-1, 2).astype(np.int32)], 1)
    a = np.where(reg > 0, 0, 255).astype(np.uint8)
    if feather:
        a = cv2.GaussianBlur(a, (0, 0), feather)
    img[..., 3] = np.minimum(img[..., 3], a)
    return img, box


def rectwindow(img, box, r=0):
    img = rgba(img)
    x0, y0, x1, y1 = box
    m = np.zeros(img.shape[:2], np.uint8)
    if r:
        cv2.rectangle(m, (x0 + r, y0), (x1 - r, y1), 1, -1)
        cv2.rectangle(m, (x0, y0 + r), (x1, y1 - r), 1, -1)
        yy, xx = np.indices(m.shape)
        for cx, cy in ((x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)):
            m[(xx - cx) ** 2 + (yy - cy) ** 2 <= r * r] = 1
    else:
        m[y0:y1, x0:x1] = 1
    img[..., 3] = np.where(m > 0, 0, img[..., 3])
    return img, box


def ellipsewindow(img, box):
    img = rgba(img)
    x0, y0, x1, y1 = box
    m = np.zeros(img.shape[:2], np.uint8)
    yy, xx = np.indices(m.shape)
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    m[((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1] = 1
    img[..., 3] = np.where(m > 0, 0, img[..., 3])
    return img, box


def paint(img, boxes, radius=5):
    """Paint out logos: inpaint inside each box (x0, y0, x1, y1)."""
    img = rgba(img)
    m = np.zeros(img.shape[:2], np.uint8)
    for x0, y0, x1, y1 in boxes:
        m[y0:y1, x0:x1] = 255
    rgb = cv2.inpaint(np.ascontiguousarray(img[..., :3]), m, radius, cv2.INPAINT_TELEA)
    img[..., :3] = rgb
    return img


def fill(img, boxes, col):
    img = rgba(img)
    for x0, y0, x1, y1 in boxes:
        img[y0:y1, x0:x1, :3] = col
    return img


def components(img, min_area=1500, join=6):
    """Split a sticker sheet: one crop per separate piece (alpha > 0)."""
    a = (img[..., 3] > 40).astype(np.uint8)
    if join:
        a2 = cv2.dilate(a, np.ones((3, 3), np.uint8), iterations=join)
    else:
        a2 = a
    n, lab, stats, _ = cv2.connectedComponentsWithStats(a2, connectivity=8)
    out = []
    for k in range(1, n):
        x, y, w, h, area = stats[k]
        if area < min_area:
            continue
        piece = img[y:y + h, x:x + w].copy()
        keep = (lab[y:y + h, x:x + w] == k)
        piece[..., 3] = np.where(keep, piece[..., 3], 0)
        out.append(((x, y, x + w, y + h), piece))
    out.sort(key=lambda t: (t[0][1] // 80, t[0][0]))
    return out


def trim(img, pad=2):
    a = img[..., 3] > 8
    ys, xs = np.nonzero(a)
    if not len(xs):
        return img
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    x1, y1 = min(xs.max() + pad + 1, img.shape[1]), min(ys.max() + pad + 1, img.shape[0])
    return img[y0:y1, x0:x1]


def save(img, name, maxside=900, quality=88):
    """Save as WebP under out/<name>.webp; returns the scale applied."""
    os.makedirs(os.path.dirname(f'{OUT}/{name}'), exist_ok=True)
    im = Image.fromarray(img, 'RGBA' if img.shape[2] == 4 else 'RGB')
    s = min(1, maxside / max(im.size))
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    if im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] == 255:
        im = im.convert('RGB')
    im.save(f'{OUT}/{name}.webp', 'WEBP', quality=quality, method=6)
    return s, im.size


def holes(img, col=None, tol=20, min_area=400):
    """Also clear enclosed background-coloured holes (inside letters, rings)."""
    img = rgba(img)
    col = bg_colour(img) if col is None else col
    m = _near(img, col, tol) & (img[..., 3] > 0)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4)
    for k in range(1, n):
        if stats[k][4] >= min_area:
            img[..., 3][lab == k] = 0
    return img


def trimoff(img, pad=2):
    a = img[..., 3] > 8
    ys, xs = np.nonzero(a)
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    x1, y1 = min(xs.max() + pad + 1, img.shape[1]), min(ys.max() + pad + 1, img.shape[0])
    return img[y0:y1, x0:x1], (x0, y0)
