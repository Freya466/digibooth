# Builds the processed collage assets from raw/ into out/<theme>/<kind>/<name>.webp
# plus out/manifest.json. Coordinates are in the source image's pixels.
import sys, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from cut import *

MAN = []
only = set(sys.argv[1:])


def record(theme, kind, name, img, window=None, src=None, note=''):
    maxside = {'bg': 1400, 'holder': 1000, 'sticker': 640}[kind]
    if theme == 'artsy': maxside = {'bg': 1100, 'holder': 800, 'sticker': 420}[kind]  # a big kit: keep it light
    s, (w, h) = save(img, f'{theme}/{kind}/{name}', maxside=maxside, quality=84 if kind == 'bg' else 88)
    e = {'theme': theme, 'kind': kind, 'name': name, 'w': w, 'h': h, 'src': src, 'note': note}
    if window:
        H, W = img.shape[:2]
        x0, y0, x1, y1 = window
        e['window'] = [round(x0 / W, 4), round(y0 / H, 4), round((x1 - x0) / W, 4), round((y1 - y0) / H, 4)]
    MAN.append(e)


def bg(theme, name, src, box=None, paints=(), note=''):
    if only and str(src) not in only: return
    img = load(src)
    if paints: img = paint(img, paints)[..., :3]
    if box: img = crop(img, box)
    record(theme, 'bg', name, img, src=src, note=note)


def holder(theme, name, src, box=None, cut=None, paints=(), win=None, note='', post=None):
    """win: ('seed', x, y, tol) | ('rect', x0, y0, x1, y1, r) | ('ellipse', x0, y0, x1, y1) | ('hole',)"""
    if only and str(src) not in only: return
    img = rgba(load(src))
    if paints: img = paint(img, paints)
    wbox = None
    if win and win[0] == 'seed':
        img, wbox = window(img, (win[1], win[2]), tol=win[3], shape=win[4] if len(win) > 4 else None)
    elif win and win[0] == 'rect':
        img, wbox = rectwindow(img, win[1:5], win[5] if len(win) > 5 else 0)
    elif win and win[0] == 'ellipse':
        img, wbox = ellipsewindow(img, win[1:5])
    if cut is not None:
        a = img[..., 3].copy()
        img = cutbg(img[..., :3], tol=cut)
        img[..., 3] = np.minimum(img[..., 3], a)
    if post: img = post(img)
    ox = oy = 0
    if box:
        img = crop(img, box); ox, oy = box[0], box[1]
    if cut is not None:
        img, (tx, ty) = trimoff(img); ox += tx; oy += ty
    if wbox:
        wbox = (wbox[0] - ox, wbox[1] - oy, wbox[2] - ox, wbox[3] - oy)
    record(theme, 'holder', name, img, window=wbox, src=src, note=note)


def sticker(theme, name, src, box=None, cut=28, paints=(), hole=None, note='', oval=False):
    if only and str(src) not in only: return
    img = rgba(load(src))
    if paints: img = paint(img, paints)
    if box: img = crop(img, box)
    if cut is not None: img = cutbg(img[..., :3], tol=cut)
    if hole: img = holes(img, min_area=hole)
    if oval:
        img, _ = ellipsewindow(img, (0, 0, img.shape[1], img.shape[0]))
        img[..., 3] = 255 - img[..., 3]
    img = trim(img)
    record(theme, 'sticker', name, img, src=src, note=note)


def sheet(theme, src, picks, cut=28, join=2, min_area=1500, hole=None, col=None):
    if only and str(src) not in only: return
    img = cutbg(load(src), tol=cut, col=col)
    if hole: img = holes(img, min_area=hole)
    parts = components(img, min_area, join)
    for k, name in picks.items():
        record(theme, 'sticker', name, trim(parts[k][1]), src=src)


# ---------------- Backgrounds ----------------
bg('editorial', 'ribbed-stone', 1)
bg('editorial', 'laid-paper', 12)
bg('editorial', 'grid-paper', 15)
bg('editorial', 'cream-croc', 22)
bg('editorial', 'fluted-linen', 24)
bg('editorial', 'beige-lace', 38)
bg('editorial', 'frosted-glass', 18)
bg('retro', 'glass-tiles-teal', 25)
bg('retro', 'velvet-stripe', 27)
bg('retro', 'tiger', 29)
bg('retro', 'glass-tiles-plum', 33)
bg('retro', 'burgundy-leopard', 34)
bg('retro', 'zebra-studs', 35)
bg('retro', 'lipstick', 37, note='low resolution (345 px wide)')
bg('retro', 'lace-polka', 44, box=(0, 0, 718, 1198))
bg('y2k', 'leopard-stars', 36)
bg('y2k', 'silver-sequin', 39, box=(16, 46, 660, 1150))
bg('y2k', 'pink-crystal', 69)
bg('y2k', 'iridescent-glass', 72)
bg('y2k', 'sequin-waves', 73)
bg('y2k', 'pearl-mosaic', 76)
bg('y2k', 'pink-plastic', 88)
bg('y2k', 'pink-mosaic', 92)
bg('y2k', 'liquid-chrome', 70, box=(0, 0, 736, 1472))

# ---------------- Holders ----------------
# Minimal Editorial
holder('editorial', 'ornate-frame', 0, cut=18, win=('rect', 95, 170, 615, 1010, 0))
holder('editorial', 'turntable', 2, win=('seed', 332, 360, 22))
holder('editorial', 'lace-glove', 3, box=(100, 120, 640, 845), cut=14, win=('seed', 360, 300, 16))
holder('editorial', 'rotary-dial', 5, cut=14, win=('seed', 380, 430, 26))
holder('editorial', 'paper-stack', 6, cut=40, win=('rect', 104, 350, 484, 820, 0))
holder('editorial', 'camcorder', 7, cut=14, win=('seed', 270, 450, 20))
holder('editorial', 'silver-tray', 8, cut=42, win=('seed', 360, 600, 16))
holder('editorial', 'typewriter', 9, cut=8, win=('rect', 214, 392, 506, 742, 0))
holder('editorial', 'kraft-notebook', 13, box=(62, 78, 672, 972), win=('rect', 100, 600, 640, 940, 0))
holder('editorial', 'mic-frame', 17, cut=14, win=('seed', 328, 520, 18))
holder('editorial', 'silver-plate', 23, box=(120, 170, 736, 700), cut=14, win=('seed', 360, 430, 16))
holder('editorial', 'chrome-dial', 94, cut=34, win=('ellipse', 238, 334, 498, 594))

# Retro Rock
holder('retro', 'polka-digicam', 30, cut=24, paints=[(200, 546, 300, 574)], win=('seed', 250, 690, 20))
holder('retro', 'kunst-polaroid', 40, box=(103, 240, 576, 860), win=('rect', 122, 338, 544, 762, 0))
holder('retro', 'zebra-frame', 42, box=(5, 110, 731, 1200), win=('rect', 107, 243, 628, 1063, 0))
holder('retro', 'red-player', 47, cut=20, paints=[(188, 432, 246, 450)], win=('seed', 370, 230, 20))
holder('retro', 'burgundy-digicam', 48, cut=20, paints=[(200, 138, 298, 164)], win=('seed', 250, 280, 20))
holder('retro', 'oval-frame', 54, cut=20, win=('seed', 370, 430, 24))
holder('retro', 'star-frame', 58, box=(17, 72, 336, 482), win=('rect', 55, 110, 298, 447, 0))
holder('retro', 'tv-wood', 45, box=(5, 0, 732, 458), cut=20, win=('seed', 260, 200, 26))
holder('retro', 'tv-cream', 45, box=(5, 466, 732, 920), cut=20, win=('seed', 280, 700, 26))
holder('retro', 'tv-black', 45, box=(40, 930, 700, 1364), cut=20, win=('seed', 300, 1130, 26))

# Y2K Digicam
holder('y2k', 'silver-pda', 62, box=(80, 20, 660, 362), cut=20, paints=[(148, 168, 174, 212)], win=('seed', 300, 190, 20))
holder('y2k', 'pink-digicam', 62, box=(70, 360, 668, 712), cut=20,
       paints=[(312, 380, 505, 408), (268, 668, 350, 692)], win=('seed', 300, 550, 20))
holder('y2k', 'sticker-digicam', 62, box=(80, 712, 660, 1080), cut=20, paints=[(266, 1012, 322, 1032)],
       win=('seed', 290, 900, 20))
holder('y2k', 'canon-silver', 64, box=(0, 20, 450, 340), cut=24, paints=[(118, 110, 182, 130)],
       win=('rect', 50, 128, 246, 276, 0))
holder('y2k', 'blue-compact', 64, box=(460, 30, 722, 436), cut=24, win=('seed', 590, 180, 20))
holder('y2k', 'silver-compact', 64, box=(5, 380, 452, 668), cut=24, paints=[(288, 582, 352, 602)],
       win=('seed', 315, 500, 20))
holder('y2k', 'sage-compact', 64, box=(455, 455, 724, 855), cut=24, paints=[(644, 546, 668, 614)],
       win=('seed', 570, 570, 20))
holder('y2k', 'gold-compact', 64, box=(10, 705, 445, 980), cut=24, paints=[(148, 945, 188, 964), (60, 718, 220, 730)],
       win=('seed', 165, 850, 20))
holder('y2k', 'silver-zoom', 64, box=(10, 995, 455, 1295), cut=24,
       paints=[(183, 1012, 348, 1032), (148, 1252, 212, 1270)], win=('seed', 180, 1150, 20))
holder('y2k', 'red-slim', 64, box=(474, 884, 726, 1296), cut=24, paints=[(485, 1006, 503, 1056)],
       win=('seed', 590, 1050, 20))
holder('y2k', 'paint-window', 67, cut=14, paints=[(36, 28, 64, 62)], win=('seed', 300, 300, 20))
holder('y2k', 'lilac-handheld', 71, cut=20, paints=[(140, 552, 380, 584), (274, 638, 466, 690)],
       win=('seed', 370, 330, 20))
holder('y2k', 'camera-prints', 78, box=(20, 596, 722, 1070), cut=30,
       paints=[(298, 628, 572, 670), (222, 1006, 318, 1038)], win=('seed', 280, 850, 20))
holder('y2k', 'pink-flip-console', 80, paints=[(148, 446, 408, 478)], win=('rect', 42, 30, 512, 432, 14))
holder('y2k', 'lilac-paint', 81, cut=14, paints=[(30, 23, 68, 60)], win=('seed', 400, 400, 16))
holder('y2k', 'blue-digicam', 83, cut=20, paints=[(198, 145, 298, 167)], win=('seed', 250, 290, 20))
holder('y2k', 'sticker-mp3', 86, win=('rect', 108, 82, 588, 420, 6))
holder('y2k', 'rhinestone-mp3', 95, win=('rect', 112, 62, 628, 458, 8))
holder('y2k', 'swivel-phone', 96, cut=16, win=('seed', 250, 120, 20))
holder('y2k', 'classic-mp3', 20, win=('rect', 56, 56, 676, 530, 8))

# ---------------- Stickers ----------------
sheet('y2k', 85, {0: 'chrome-balloon-dog', 1: 'chrome-drip-heart', 2: 'chrome-star', 3: 'chrome-daisy',
                  5: 'pearl-heart', 6: 'glass-bunny', 7: 'chrome-bears', 8: 'melt-heart', 9: 'chrome-moon',
                  11: 'chrome-candy', 12: 'chrome-cloud', 13: 'pearl-balloon-dog', 14: 'chrome-heart-2'}, join=6)
sheet('y2k', 84, {k: f'animal-star-{k + 1}' for k in range(11)})
sheet('y2k', 75, {0: 'vinyl-red', 1: 'cd-silver', 2: 'vinyl-white', 3: 'cd-white', 4: 'vinyl-pink', 5: 'cd-lilac'})
sheet('y2k', 65, {0: 'chrome-1', 1: 'chrome-2', 2: 'chrome-3', 3: 'chrome-4', 4: 'chrome-5', 5: 'chrome-6',
                  7: 'chrome-9'}, hole=300)
sticker('y2k', 'chrome-78', 65, box=(10, 830, 480, 1280), hole=300)
sticker('y2k', 'film-ribbon', 89, box=(0, 0, 523, 585))
sticker('y2k', 'error-windows', 90)
sticker('y2k', 'chrome-drip-top', 74, box=(170, 0, 675, 560), cut=18)
sticker('y2k', 'chrome-drip-bottom', 74, box=(0, 460, 675, 1190), cut=18)
sticker('y2k', 'xoxo-patch', 66, box=(200, 62, 478, 196), cut=None, oval=True)
sticker('y2k', 'zzz', 82, box=(455, 755, 590, 855), cut=40)
sticker('y2k', 'disco-ball', 82, box=(621, 737, 733, 838), cut=40)
sticker('y2k', 'blue-flower', 82, box=(610, 470, 720, 565), cut=40)
sticker('y2k', 'hourglass', 82, box=(568, 678, 628, 755), cut=40)

sheet('retro', 43, {1: 'fingerprint-heart', 3: 'cinema-ticket', 4: 'memories-plate', 5: 'heart-locket',
                    7: 'disco-ball', 8: 'heart-stamp', 9: 'gingham-bow', 16: 'red-lips',
                    17: 'cherry-word', 19: 'cherries-photo'})
sticker('retro', 'august', 43, box=(24, 462, 206, 532))
sticker('retro', 'love-letters', 43, box=(272, 588, 490, 672))
sheet('retro', 31, {0: 'cd-zebra', 1: 'cd-lace', 2: 'cd-leopard'}, cut=20)
sheet('retro', 52, {0: 'halftone-lips-1', 1: 'halftone-lips-2', 2: 'halftone-lips-3'})
sticker('retro', 'burgundy-lily', 49)
sticker('retro', 'leopard-lily', 50)
sticker('retro', 'red-lace', 51, box=(290, 0, 445, 1308))
sticker('retro', 'phone-handset', 19, box=(40, 0, 270, 730), cut=20)
sticker('retro', 'clear-cassette', 21, box=(40, 100, 352, 590), cut=16)
sticker('editorial', 'ivory-lace', 53, box=(270, 0, 410, 1200), cut=14)
sheet('editorial', 52, {0: 'halftone-lips-1', 1: 'halftone-lips-2'})
sheet('editorial', 43, {5: 'heart-locket', 3: 'cinema-ticket'})
sticker('editorial', 'phone-handset', 19, box=(40, 0, 270, 730), cut=20)
sticker('editorial', 'clear-cassette', 21, box=(40, 100, 352, 590), cut=16)


# ---------------- A Little Artsy (owner's "scrapbook" Drive folder, raw/100.jpg … raw/161.jpg) ----------------
# Backgrounds
for name, src in [('candy-stripe', 100), ('sage-plaid', 101), ('rose-gingham', 102), ('burgundy-corduroy', 107),
                  ('olive-corduroy', 108), ('folded-olive-paper', 109), ('denim-lace-dots', 129),
                  ('denim-lace-stars', 133), ('denim-lace', 152), ('denim-eyelet-gingham', 155),
                  ('pastel-tiles', 157), ('botanical-diamonds', 159), ('denim-lace-plaid', 160),
                  ('rose-lace-on-sage', 161)]:
    bg('artsy', name, src)
bg('artsy', 'art-tiles', 158, paints=[(100, 160, 190, 190)])
bg('artsy', 'cherubs', 120, box=(0, 0, 342, 615))
bg('artsy', 'heart-grid', 120, box=(348, 0, 675, 615))
bg('artsy', 'burgundy-lace', 120, box=(0, 625, 342, 1200))
bg('artsy', 'rose-stripe', 120, box=(348, 625, 675, 1200))

# Holders
holder('artsy', 'deckle-ribbon-card', 103, box=(40, 200, 712, 672), cut=16, win=('rect', 188, 262, 652, 610, 0))
holder('artsy', 'deckle-seal-card', 104, box=(18, 418, 712, 1012), cut=12, win=('rect', 72, 522, 668, 958, 0))
holder('artsy', 'lace-doily-frame', 105, cut=40, win=('rect', 132, 242, 553, 953, 0))
holder('artsy', 'lace-oval-frame', 106, cut=40, win=('ellipse', 152, 268, 590, 922))
holder('artsy', 'ring-binder', 110, box=(0, 92, 736, 895), win=('rect', 150, 112, 725, 880, 0))
holder('artsy', 'gilt-oval', 117, box=(337, 17, 660, 486), cut=20, win=('seed', 500, 250, 22))
holder('artsy', 'gilt-baroque', 117, box=(21, 135, 337, 403), cut=20, win=('seed', 180, 270, 22))
holder('artsy', 'silver-heart', 117, box=(3, 457, 310, 746), cut=20, win=('seed', 160, 600, 22))
holder('artsy', 'gold-rose-heart', 117, box=(320, 483, 676, 856), cut=20, win=('seed', 500, 660, 22))
holder('artsy', 'gilt-tall', 117, box=(29, 853, 337, 1268), cut=20, win=('seed', 180, 1060, 22))
holder('artsy', 'powder-oval', 117, box=(360, 871, 664, 1250), cut=20, win=('seed', 510, 1060, 22))
holder('artsy', 'burgundy-oval', 121, cut=20, win=('seed', 310, 400, 22))
holder('artsy', 'sage-bow-oval', 124, cut=20, win=('seed', 370, 650, 22))
holder('artsy', 'blue-baroque', 125, box=(47, 79, 338, 339), cut=20, win=('seed', 190, 210, 22))
holder('artsy', 'cream-scroll-oval', 125, box=(366, 86, 685, 334), cut=20, win=('seed', 525, 210, 22))
holder('artsy', 'mint-frame', 125, box=(35, 370, 410, 669), cut=20, win=('seed', 220, 520, 22))
holder('artsy', 'gold-corner-frame', 125, box=(444, 407, 704, 644), cut=20, win=('seed', 575, 525, 22))
holder('artsy', 'sage-cameo', 125, box=(24, 703, 349, 970), cut=20, win=('ellipse', 70, 746, 302, 932))
holder('artsy', 'pink-baroque', 125, box=(379, 698, 703, 981), cut=20, win=('seed', 540, 840, 22))
holder('artsy', 'rose-frame', 125, box=(39, 1015, 338, 1246), cut=20, win=('seed', 190, 1130, 22))
holder('artsy', 'blue-scroll-frame', 125, box=(373, 1007, 700, 1259), cut=20, win=('seed', 535, 1130, 22))
holder('artsy', 'star-mat', 123, box=(12, 89, 342, 511), cut=16, win=('rect', 92, 180, 262, 415, 0))
holder('artsy', 'lace-on-plaid', 123, box=(17, 540, 365, 1150), cut=16, win=('rect', 75, 680, 315, 1010, 0))
holder('artsy', 'gingham-polaroid', 123, box=(433, 507, 713, 844), cut=16, win=('seed', 565, 650, 22))
holder('artsy', 'star-frame', 123, box=(386, 853, 713, 1295), cut=16, win=('seed', 545, 1075, 22))
for k, (name, b) in enumerate([('ticket-berry', (569, 20, 701, 222)), ('ticket-sage', (409, 249, 545, 451)),
                               ('ticket-cream', (578, 243, 723, 459)), ('ticket-plum', (32, 732, 175, 943))]):
    x0, y0, x1, y1 = b
    holder('artsy', name, 119, box=b, cut=14, win=('rect', x0 + 16, y0 + 38, x1 - 16, y1 - 38, 0))
    sticker('artsy', name.split('-')[1] + '-ticket', 119, box=b, cut=14)   # the same ticket as a plain sticker (owner)
holder('artsy', 'pansy-label', 122, box=(0, 0, 714, 473), paints=[(430, 432, 640, 456)], win=('ellipse', 158, 88, 558, 386))
holder('artsy', 'blossom-label', 122, box=(0, 491, 715, 946), win=('rect', 106, 600, 606, 836, 0))
holder('artsy', 'fleur-label', 122, box=(0, 964, 714, 1426), paints=[(250, 1392, 470, 1426)],
       win=('rect', 178, 1082, 545, 1318, 0))
# The same labels as plain stickers (owner's request).
sticker('artsy', 'label-pansy', 122, box=(0, 0, 714, 473), paints=[(430, 432, 640, 456)], cut=None)
sticker('artsy', 'label-blossom', 122, box=(0, 491, 715, 946), cut=None)
sticker('artsy', 'label-fleur', 122, box=(0, 964, 714, 1426), paints=[(250, 1392, 470, 1426)], cut=None)
holder('artsy', 'old-ticket', 126, box=(24, 301, 245, 676), cut=10, win=('rect', 42, 362, 214, 640, 0))
holder('artsy', 'wish-polaroid', 126, box=(272, 637, 466, 833), cut=10, win=('seed', 370, 700, 18))
# The pockets are stickers, not holders (owner's request).
sticker('artsy', 'pink-pocket', 131, cut=14)
sticker('artsy', 'denim-pocket', 156, cut=14)
sticker('artsy', 'earbud-pocket', 153, cut=16)
holder('artsy', 'clipped-notebook', 132, cut=14, win=('rect', 365, 70, 635, 470, 0))
holder('artsy', 'keepsake-tin', 135, cut=14, win=('rect', 76, 716, 680, 1094, 12))
holder('artsy', 'flower-cameo', 142, box=(20, 140, 720, 1075), win=('ellipse', 140, 330, 600, 966))
holder('artsy', 'gold-heart', 145, box=(358, 807, 637, 1101), cut=20, win=('seed', 497, 950, 22))
holder('artsy', 'lace-card-bow', 116, box=(208, 160, 478, 343), cut=14, win=('rect', 248, 191, 440, 321, 0))
holder('artsy', 'lace-card-clip', 116, box=(291, 1082, 525, 1270), cut=14, win=('rect', 328, 1136, 489, 1239, 0))
holder('artsy', 'eyelet-envelope', 116, box=(538, 1040, 731, 1272), cut=14, win=('seed', 630, 1140, 16))
holder('artsy', 'linen-envelope', 116, box=(45, 1083, 263, 1274), cut=14, win=('rect', 70, 1096, 238, 1172, 0))

# Stickers
sheet('artsy', 111, {0: 'glass-bow', 1: 'tortoise-star', 2: 'floral-clip', 3: 'sage-pin', 5: 'striped-claw-clip',
                     6: 'chrome-pink-bow', 7: 'heart-clip-note', 8: 'lilac-star-pin', 10: 'pearl-flower',
                     11: 'burgundy-clip', 12: 'heart-paperclip', 15: 'gold-bow-clip'})
sheet('artsy', 112, {3: 'heart-tin', 4: 'pink-pin', 7: 'cherry-pin', 10: 'pink-flower-clip', 11: 'safety-pin',
                     13: 'cream-heart-clip', 14: 'crystal-pin'})
sheet('artsy', 113, {0: 'polka-bow', 1: 'red-gingham-bow', 2: 'sage-gingham-bow', 3: 'sage-satin-bow',
                     4: 'blue-satin-bow', 6: 'brown-gingham-bow', 7: 'velvet-bow', 8: 'cocoa-satin-bow',
                     9: 'seersucker-bow'})
sheet('artsy', 115, {0: 'love-note-heart', 1: 'script-scrap', 2: 'burlap-hearts', 3: 'butterfly-scrap',
                     4: 'pink-blossom', 5: 'grapefruit', 6: 'good-times', 7: 'toile-scrap', 11: 'newsprint-heart', 12: 'blue-gingham-scrap', 13: 'plaid-scrap', 14: 'love-badge'}, join=0)
sheet('artsy', 127, {2: 'valentine-stamp', 6: 'love-letter-scrap',
                     7: 'bow-blossom', 8: 'red-lace-scrap', 9: 'letter-bundle', 10: 'cupid-bow'}, join=0)
sheet('artsy', 140, {2: 'ivy', 4: 'gramophone', 5: 'green-butterfly',
                     6: 'star-wand', 7: 'gold-sparkle', 10: 'coral-hibiscus', 11: 'lily-bells', 13: 'lilac-bloom', 14: 'moon-seal', 15: 'yellow-blossoms', 17: 'rose-teapot',
                     18: 'pink-bow-seal'}, join=0)
sticker('artsy', 'cream-bow', 140, box=(455, 23, 602, 195))
sticker('artsy', 'swan', 140, box=(451, 190, 656, 428))
sheet('artsy', 141, {0: 'cloud', 2: 'willow', 3: 'flower-envelope', 4: 'heather', 5: 'dove', 6: 'quote-plaque',
                     7: 'sacred-heart'}, join=0)
sheet('artsy', 116, {4: 'brass-corner', 5: 'quill', 6: 'gold-filigree', 9: 'lace-envelope',
                     10: 'floral-washi'}, cut=14, col=(255, 255, 255))
sheet('artsy', 126, {1: 'ps-envelope', 2: 'old-postcard', 6: 'memories-plate', 8: 'love-seal', 9: 'i-love-you-plate'},
      cut=10, col=(229, 229, 229))
sheet('artsy', 138, {0: 'pink-leaf-button', 1: 'clay-flower-button', 12: 'pink-flower-button'})
sheet('artsy', 139, {1: 'brass-daisy-button', 2: 'rose-button', 3: 'scallop-button', 9: 'filigree-button',
                     22: 'cameo-button'}, cut=12)
sheet('artsy', 143, {1: 'alstroemeria', 2: 'pink-lily', 3: 'green-orchid', 5: 'lotus'})
sheet('artsy', 145, {0: 'gilt-swan', 1: 'rose-wax-seal', 2: 'cream-hibiscus', 3: 'lace-butterfly',
                     4: 'wine-hibiscus'})
sheet('artsy', 147, {2: 'wine-lace-trim', 3: 'red-lace-trim', 4: 'wine-bow', 5: 'red-plaque', 6: 'red-stamp'},
      cut=20)
sheet('artsy', 148, {0: 'red-lace-band', 6: 'red-fan', 7: 'wine-lily', 8: 'wine-clock', 9: 'rose-garland',
                     10: 'clip-note'}, cut=20)
sheet('artsy', 149, {0: 'wine-orchids', 1: 'red-hibiscus', 3: 'wine-magnolia', 4: 'black-rose', 10: 'red-carnation'})
sheet('artsy', 114, {3: 'red-kiss', 4: 'red-kiss-2'}, cut=24)
sticker('artsy', 'pink-ribbon', 118, cut=20)
sticker('artsy', 'cream-ribbon', 151, cut=20)
sticker('artsy', 'sage-lace-trim', 134, box=(280, 0, 450, 1308), cut=20)
sticker('artsy', 'heart-padlock', 144, cut=20)
sticker('artsy', 'brass-corner-2', 146, cut=20)
sticker('artsy', 'pink-basket', 137, box=(70, 425, 665, 865), cut=20)
sticker('artsy', 'gold-basket', 137, box=(55, 865, 705, 1305), cut=20)
sticker('artsy', 'gingham-basket', 136, cut=20)
sticker('artsy', 'rose-lace-border', 154, box=(0, 272, 736, 425), cut=18)

json.dump(MAN, open(f'{OUT}/manifest.json', 'w'), indent=1)
print(len(MAN), 'assets')
