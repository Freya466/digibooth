# Copies processed assets into the themes and writes themes/<id>/collage/pieces.js
import json, shutil, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'themes')
man = json.load(open('out/manifest.json'))
title = lambda n: n.replace('-', ' ').capitalize()
for theme in ('editorial', 'y2k', 'retro', 'artsy'):
    d = f'{R}/{theme}/collage'
    if os.path.isdir(d): shutil.rmtree(d)
    os.makedirs(d)
    bgs, hs, ss = [], [], []
    for e in man:
        if e['theme'] != theme: continue
        sub = {'bg': 'backgrounds', 'holder': 'holders', 'sticker': 'stickers'}[e['kind']]
        os.makedirs(f'{d}/{sub}', exist_ok=True)
        rel = f'collage/{sub}/{e["name"]}.webp'
        shutil.copy(f'out/{theme}/{e["kind"]}/{e["name"]}.webp', f'{R}/{theme}/{rel}')
        a = e['w'] / e['h']
        if e['kind'] == 'bg':
            bgs.append(f"  {{ id: '{e['name']}', name: '{title(e['name'])}', image: '{rel}' }},")
        elif e['kind'] == 'sticker':
            ss.append(f"  {{ id: '{e['name']}', name: '{title(e['name'])}', aspect: {a:.4f}, image: '{rel}' }},")
        else:
            fx, fy, fw, fh = e['window']; A = 100 * a
            win = f"{{ x: {fx*A:.2f}, y: {fy*100:.2f}, w: {fw*A:.2f}, h: {fh*100:.2f} }}"
            hs.append(f"  {{ id: '{e['name']}', name: '{title(e['name'])}', aspect: {a:.4f}, accepts: 'photo', image: '{rel}', window: {win} }},")
    with open(f'{d}/pieces.js', 'w') as f:
        f.write('// Collage pieces made from photos (owner-supplied, cleaned up by tools/assets/). Generated: edit the\n'
                '// build spec, not this file. Holders: the photo shows through the transparent window under the image.\n\n')
        f.write('export const imageBackgrounds = [\n' + '\n'.join(bgs) + '\n];\n\n')
        f.write('export const imageHolders = [\n' + '\n'.join(hs) + '\n];\n\n')
        f.write('export const imageStickers = [\n' + '\n'.join(ss) + '\n];\n')
    print(theme, len(bgs), len(hs), len(ss))
