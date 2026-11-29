"""Turn the GPT Image 2.6 koi (art-src/v2/<name>.png, one per file, already
transparent) into trimmed, fin-softened .webp files and update the koi
entries in public/pond/manifest.json. Flora and floor entries are kept."""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from process_art import OUT, ROOT, save_webp, soften_fins  # noqa: E402

SRC = os.path.join(ROOT, 'art-src', 'v2')
NAMES = ['kohaku', 'sanke', 'showa', 'tancho', 'gold', 'platinum', 'pink', 'skyblue', 'shusui', 'kujaku']

koi = []
for name in NAMES:
    im = Image.open(os.path.join(SRC, f'{name}.png')).convert('RGBA')
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 8)
    pad = 8
    im = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad),
                  min(im.width, xs.max() + 1 + pad), min(im.height, ys.max() + 1 + pad)))
    im, meta = soften_fins(im)
    size, nbytes = save_webp(im, f'koi-{name}.webp', 1024, 82)
    meta.update({'name': name, 'file': f'koi-{name}.webp', 'w': size[0], 'h': size[1]})
    koi.append(meta)
    print(f'koi-{name}: {size} {nbytes // 1024} KB  bodyHalf={meta["bodyHalf"]} spine={meta["spine"]} tail={meta["tailStart"]}')

path = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(path))
manifest['koi'] = koi
json.dump(manifest, open(path, 'w'), indent=1)
print('updated manifest')
