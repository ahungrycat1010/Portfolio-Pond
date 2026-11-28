"""Repair koi sheet A after background removal.

The remover dropped some sheer white fins on the white-background sheet
(tancho, gold tail, sanke pectorals). This rebuilds them:
  * kohaku / tancho / gold: fuse remover alpha with a colour-difference key
    taken from the original white-background render, limited to the fish's
    mirrored silhouette so the soft drop shadow is not picked up.
  * sanke: mirror the intact pectoral fin across the spine (koi are
    symmetric seen from above).
  * showa: remover output is already clean.
Writes art-src/kohA_fixed.png, which process_art.py prefers when present.
"""
import os

import numpy as np
from PIL import Image, ImageFilter

SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "art-src")

o = np.asarray(Image.open(os.path.join(SRC, "kohA.png")).convert("RGB")).astype(np.float32)
t = np.asarray(Image.open(os.path.join(SRC, "kohA_t.png")).convert("RGBA")).astype(np.float32)
ra = t[..., 3] / 255
H, W = ra.shape

# per-row background colour estimated from pixels the remover marked empty
bg = np.zeros_like(o)
for y in range(H):
    m = ra[y] < 0.01
    bg[y] = np.median(o[y][m], axis=0) if m.sum() > 20 else 245
key = np.clip((np.sqrt(((o - bg) ** 2).sum(2)) - 5) / 22, 0, 1)

sil = ra > 0.04
rowhas = sil.sum(1) > 4
bands, inb = [], False
for y in range(H):
    if rowhas[y] and not inb:
        s, inb = y, True
    if not rowhas[y] and inb:
        if y - s > 120:
            bands.append((s, y))
        inb = False
assert len(bands) == 5, bands
names = ["kohaku", "sanke", "showa", "tancho", "gold"]

out = t.copy()
for (s, e), name in zip(bands, names):
    pad = 60
    s0, e0 = max(0, s - pad), min(H, e + pad)
    solid = ra[s0:e0] > 0.92
    spine = int((solid * np.arange(s0, e0)[:, None]).sum() / solid.sum())
    ys = np.arange(s0, e0)
    my = np.clip(2 * spine - ys, 0, H - 1)
    band_a = ra[s0:e0]
    mir_a = ra[my]
    if name == "showa":
        continue
    if name == "sanke":
        # body half-width per column from solid pixels; mirror only outside it
        body = (np.abs(ys[:, None] - spine) < (solid.sum(0)[None, :] / 2 * 0.55))
        take = (mir_a > band_a + 0.05) & ~body
        out[s0:e0][take] = t[my][take]
        continue
    full = np.zeros((H, W), bool)
    full[s0:e0] = sil[s0:e0]
    mir = np.zeros_like(full)
    mir[s0:e0] = sil[my]
    sup = np.asarray(Image.fromarray(((full | mir) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    ka = key * sup
    ka = np.asarray(Image.fromarray((ka * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))) / 255
    sl = slice(s0, e0)
    a = np.maximum(ra[sl], ka[sl])
    aa = np.maximum(a, 1e-3)[..., None]
    F = np.clip((o[sl] - (1 - aa) * bg[sl]) / aa, 0, 255)
    use = (ka[sl] > ra[sl] + 0.05)[..., None]
    out[sl, :, :3] = np.where(use, 0.5 * F + 0.5 * o[sl], t[sl, :, :3])
    out[sl, :, 3] = a * 255

Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA").save(os.path.join(SRC, "kohA_fixed.png"))
print("wrote kohA_fixed.png")
