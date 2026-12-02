"""Trim the garden pieces (art-src/garden/*.png, transparent) and save them as
compressed .webp in public/pond/, adding a "garden" entry to manifest.json."""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from process_art import OUT, ROOT, save_webp  # noqa: E402

SRC = os.path.join(ROOT, 'art-src', 'garden')
PIECES = {  # name: max width in px
    'bridge': 1400,
    'shore': 1400,
    'boulder1': 600,
    'boulder2': 600,
    'boulder3': 600,
    'pagoda': 760,
    'stone': 220,
}
# which source image each piece comes from (newer versions replace older ones)
SOURCE = {'bridge': 'bridge_arch', 'pagoda': 'pagoda45'}

garden = {}
for name, max_w in PIECES.items():
    im = Image.open(os.path.join(SRC, f'{SOURCE.get(name, name)}.png')).convert('RGBA')
    if name == 'bridge':
        im = im.rotate(90, expand=True)  # the bridge runs down the page
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 8)
    pad = 6
    im = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad),
                  min(im.width, xs.max() + 1 + pad), min(im.height, ys.max() + 1 + pad)))
    size, nbytes = save_webp(im, f'garden-{name}.webp', 360 if name == 'bridge' else max_w, 74)
    garden[name] = {'file': f'garden-{name}.webp', 'w': size[0], 'h': size[1]}
    print(f'garden-{name}: {size} {nbytes // 1024} KB')

path = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(path))
manifest['garden'] = garden
json.dump(manifest, open(path, 'w'), indent=1)
print('updated manifest')
