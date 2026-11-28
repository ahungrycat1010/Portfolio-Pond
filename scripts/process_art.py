"""Cut the Higgsfield sprite sheets into individual trimmed .webp pieces.

Inputs (art-src/):
  kohA_t.png, kohB_t.png  koi sheets, background already removed (RGBA)
  flora.png               lily pads / lotus / petals on flat black (RGB)
  floor.png               pebble pond floor (RGB)

Outputs: public/pond/*.webp and public/pond/manifest.json
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "art-src")
OUT = os.path.join(ROOT, "public", "pond")
os.makedirs(OUT, exist_ok=True)


def runs(mask_1d, min_gap, min_len):
    """Return [start, end) runs where mask is True, merging gaps < min_gap."""
    idx = np.flatnonzero(mask_1d)
    if idx.size == 0:
        return []
    out = []
    start = prev = idx[0]
    for i in idx[1:]:
        if i - prev > min_gap:
            out.append((start, prev + 1))
            start = i
        prev = i
    out.append((start, prev + 1))
    return [r for r in out if r[1] - r[0] >= min_len]


def bbox(alpha, thr):
    ys, xs = np.nonzero(alpha > thr)
    return ys.min(), ys.max() + 1, xs.min(), xs.max() + 1


def crop_pad(img, y0, y1, x0, x1, pad):
    w, h = img.size
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)))


def save_webp(img, name, max_w, quality):
    if img.width > max_w:
        h = round(img.height * max_w / img.width)
        img = img.resize((max_w, h), Image.LANCZOS)
    path = os.path.join(OUT, name)
    img.save(path, "WEBP", quality=quality, method=6, alpha_quality=85)
    return img.size, os.path.getsize(path)


def body_profile(alpha):
    """Estimate how much of each column is solid body (vs. fins).

    For each column, take the contiguous run of near-opaque pixels that
    contains the spine row, then remove the pectoral-fin bulges with a wide
    running minimum. Returns (spine_row, half_width_per_column).
    """
    h, w = alpha.shape
    solid = alpha > 235
    cols = solid.sum(axis=0)
    # spine row = weighted centre of solid pixels in the front 60% of the fish
    ys = np.arange(h)[:, None]
    front = slice(int(w * 0.08), int(w * 0.6))
    spine = int(round((solid[:, front] * ys).sum() / max(1, solid[:, front].sum())))
    half = np.zeros(w)
    for x in range(w):
        if not solid[spine, x]:
            continue
        up = spine
        while up > 0 and solid[up - 1, x]:
            up -= 1
        dn = spine
        while dn < h - 1 and solid[dn + 1, x]:
            dn += 1
        half[x] = (dn - up + 1) / 2
    win = max(3, int(w * 0.09))
    pad = np.pad(half, win, mode="edge")
    rmin = np.array([pad[i:i + 2 * win + 1].min() for i in range(w)])
    # smooth a little
    k = np.ones(win) / win
    smooth = np.convolve(np.pad(rmin, win, mode="edge"), k, mode="same")[win:-win]
    return spine, np.minimum(smooth, half + 1)


def soften_fins(img):
    """Fade fins and tail towards ~40% opacity at their tips (baked into alpha)."""
    rgba = np.asarray(img).astype(np.float32)
    alpha = rgba[..., 3]
    h, w = alpha.shape
    spine, half = body_profile(alpha)
    yy, xx = np.mgrid[0:h, 0:w]
    hw = half[xx] + 1e-3
    d = np.abs(yy - spine) - hw  # distance outside the body edge (px)
    # length of the fin from body edge to image edge in that column
    reach = np.maximum(spine, h - spine) - hw
    t = np.clip(d / np.maximum(reach * 0.85, 1), 0, 1)
    # tail: everything past the end of the body profile
    body_cols = np.flatnonzero(half > h * 0.04)
    tail_start = body_cols.max() if body_cols.size else int(w * 0.75)
    tail_t = np.clip((xx - tail_start) / max(1, w - tail_start), 0, 1)
    # also soften tail near the caudal peduncle a bit before profile ends
    t = np.maximum(t, tail_t)
    edge_soft = np.clip(d / 6.0, 0, 1)  # don't touch the body itself
    fade = 1.0 - 0.6 * (t ** 0.85) * np.maximum(edge_soft, tail_t)
    rgba[..., 3] = alpha * fade
    body_half_ratio = float(np.median(half[body_cols]) / h) if body_cols.size else 0.14
    out = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA")
    return out, {
        "spine": round(spine / h, 4),
        "bodyHalf": round(body_half_ratio, 4),
        "tailStart": round(tail_start / w, 4),
        # 24-sample body half-width profile (fraction of height), head -> tail
        "profile": [round(float(half[min(w - 1, int(i * (w - 1) / 23))] / h), 4) for i in range(24)],
    }


def split_koi(sheet_name, names):
    im = Image.open(os.path.join(SRC, sheet_name)).convert("RGBA")
    a = np.asarray(im)[..., 3]
    rows = runs((a > 40).sum(axis=1) > 4, min_gap=25, min_len=120)
    if len(rows) != len(names):
        sys.exit(f"{sheet_name}: expected {len(names)} koi, found {len(rows)} rows {rows}")
    result = []
    for (y0, y1), name in zip(rows, names):
        band = a[y0:y1]
        by0, by1, bx0, bx1 = bbox(band, 8)
        piece = crop_pad(im, y0 + by0, y0 + by1, bx0, bx1, 6)
        piece, meta = soften_fins(piece)
        size, nbytes = save_webp(piece, f"koi-{name}.webp", 1024, 80)
        meta.update({"name": name, "file": f"koi-{name}.webp", "w": size[0], "h": size[1]})
        result.append(meta)
        print(f"koi-{name}: {size} {nbytes // 1024} KB")
    return result


def key_black(im):
    """Matte flat black background: alpha from brightness, then un-premultiply."""
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    m = rgb.max(axis=2)
    alpha = np.clip((m - 14) / (46 - 14), 0, 1)
    # close tiny holes inside objects (dark veins) with a max filter on alpha
    a_img = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    alpha = np.maximum(alpha, np.asarray(a_img) / 255.0 * (m > 6))
    color = np.where(alpha[..., None] > 0.02, np.clip(rgb / np.maximum(alpha[..., None], 0.35), 0, 255), 0)
    rgba = np.dstack([color, alpha * 255]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def split_flora():
    im = key_black(Image.open(os.path.join(SRC, "flora.png")))
    a = np.asarray(im)[..., 3]
    rows = runs((a > 60).sum(axis=1) > 6, min_gap=20, min_len=80)
    expect = [("pad", 3, 900), ("lotus", 2, 768), ("petal", 4, 512)]
    if len(rows) != 3:
        sys.exit(f"flora: expected 3 rows, found {rows}")
    pieces = []
    for (y0, y1), (kind, n, max_w) in zip(rows, expect):
        band = a[y0:y1]
        cols = runs((band > 60).sum(axis=0) > 4, min_gap=20, min_len=60)
        if len(cols) != n:
            sys.exit(f"flora {kind}: expected {n}, found {cols}")
        for i, (x0, x1) in enumerate(cols, 1):
            sub = a[y0:y1, x0:x1]
            by0, by1, bx0, bx1 = bbox(sub, 20)
            piece = crop_pad(im, y0 + by0, y0 + by1, x0 + bx0, x0 + bx1, 4)
            name = f"{kind}-{i}.webp"
            size, nbytes = save_webp(piece, name, max_w, 82)
            pieces.append({"kind": kind, "file": name, "w": size[0], "h": size[1]})
            print(f"{name}: {size} {nbytes // 1024} KB")
    return pieces


def floor():
    im = Image.open(os.path.join(SRC, "floor.png")).convert("RGB")
    im = im.resize((2048, round(im.height * 2048 / im.width)), Image.LANCZOS)
    path = os.path.join(OUT, "floor.webp")
    im.save(path, "WEBP", quality=72, method=6)
    print(f"floor.webp: {im.size} {os.path.getsize(path) // 1024} KB")
    return {"file": "floor.webp", "w": im.width, "h": im.height}


if __name__ == "__main__":
    koi = split_koi("kohA_fixed.png" if os.path.exists(os.path.join(SRC, "kohA_fixed.png")) else "kohA_t.png", ["kohaku", "sanke", "showa", "tancho", "gold"])
    koi += split_koi("kohB_t.png", ["platinum", "pink", "skyblue", "shusui", "kujaku"])
    flora = split_flora()
    fl = floor()
    with open(os.path.join(OUT, "manifest.json"), "w") as f:
        json.dump({"koi": koi, "flora": flora, "floor": fl}, f, indent=1)
    print("wrote manifest")
