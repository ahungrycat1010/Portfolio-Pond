// Scalloped lace edges, drawn as SVG so they fit any size:
// - [data-lace]: a white lace frame with little holes around a picture
//   (competition thumbnails)
// - [data-scallop]: a cream card with a wavy scalloped edge and a stitched
//   line inside, like a vintage club card (beyond finance)
const NS = 'http://www.w3.org/2000/svg';

// a rectangle whose edges are rows of outward bumps (r = bump radius)
function scallopPath(x0, y0, x1, y1, r) {
  const edge = (len) => Math.max(1, Math.round(len / (2 * r)));
  const nx = edge(x1 - x0), ny = edge(y1 - y0);
  const bw = (x1 - x0) / nx, bh = (y1 - y0) / ny;
  let d = `M${x0} ${y0}`;
  for (let i = 1; i <= nx; i++) d += ` A${bw / 2} ${bw / 2} 0 0 1 ${x0 + i * bw} ${y0}`;
  for (let i = 1; i <= ny; i++) d += ` A${bh / 2} ${bh / 2} 0 0 1 ${x1} ${y0 + i * bh}`;
  for (let i = 1; i <= nx; i++) d += ` A${bw / 2} ${bw / 2} 0 0 1 ${x1 - i * bw} ${y1}`;
  for (let i = 1; i <= ny; i++) d += ` A${bh / 2} ${bh / 2} 0 0 1 ${x0} ${y1 - i * bh}`;
  return { d: d + ' Z', nx, ny, bw, bh };
}

function draw(el, kind) {
  let svg = el.querySelector(':scope > .lace-svg');
  if (!svg) {
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'lace-svg');
    svg.setAttribute('aria-hidden', 'true');
    el.prepend(svg);
  }
  const w = el.offsetWidth, h = el.offsetHeight;
  if (!w || !h) return;
  const pad = kind === 'lace' ? 16 : 0;
  const r = kind === 'lace' ? 7 : 22;
  const W = w + pad * 2, H = h + pad * 2;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${W}px;height:${H}px;z-index:0;pointer-events:none;overflow:visible`;
  const outer = scallopPath(r, r, W - r, H - r, r);
  let inner = '';
  if (kind === 'lace') {
    // eyelet holes, one in each scallop, and a ring of tiny dots inside
    const { nx, ny, bw, bh } = outer;
    const holes = [];
    for (let i = 0; i < nx; i++) {
      holes.push([r + bw * (i + 0.5), r + 1.5], [r + bw * (i + 0.5), H - r - 1.5]);
    }
    for (let i = 0; i < ny; i++) {
      holes.push([r + 1.5, r + bh * (i + 0.5)], [W - r - 1.5, r + bh * (i + 0.5)]);
    }
    inner = holes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#f4c6d4"/>`).join('') +
      `<rect x="${r + 7}" y="${r + 7}" width="${W - 2 * r - 14}" height="${H - 2 * r - 14}" rx="4" fill="none" stroke="#e8a3b9" stroke-width="1.3" stroke-dasharray="1.5 4" stroke-linecap="round"/>`;
    svg.innerHTML = `<path d="${outer.d}" fill="#fffaf7" stroke="#f1c2d1" stroke-width="1"/>${inner}`;
  } else {
    inner = `<rect x="${r + 12}" y="${r + 12}" width="${W - 2 * r - 24}" height="${H - 2 * r - 24}" rx="18" fill="none" stroke="#c9a6d8" stroke-width="1.6" stroke-dasharray="6 6" stroke-linecap="round"/>`;
    svg.innerHTML = `<path d="${outer.d}" fill="#fdf6ee"/>${inner}`;
  }
}

const items = [
  ...[...document.querySelectorAll('[data-lace]')].map((el) => [el, 'lace']),
  ...[...document.querySelectorAll('[data-scallop]')].map((el) => [el, 'scallop']),
];
const ro = new ResizeObserver((entries) => {
  for (const e of entries) {
    const it = items.find(([el]) => el === e.target);
    if (it) draw(it[0], it[1]);
  }
});
for (const [el, kind] of items) {
  draw(el, kind);
  ro.observe(el);
}
