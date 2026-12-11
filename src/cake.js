// A little cake decorating station: tap for a cream swirl, drag to pipe a
// line. Pick a cream colour and a tip size (S/M/L), undo, or start a new
// cake. Everything is drawn on a canvas over a photo of a plain cake.

const station = document.querySelector('[data-cake]');
if (station) {
  const canvas = station.querySelector('.cake-canvas');
  const ctx = canvas.getContext('2d');
  const cake = new Image();
  cake.src = new URL('pond/cake-plain.webp', document.baseURI).href;

  let color = station.querySelector('.cake-color.is-on')?.dataset.color || '#f6b8c8';
  let size = 1;
  const strokes = []; // { color, size, points: [[x, y], ...], swirl: bool } in 0..1 cake units
  let current = null;
  let dpr = 1, S = 300; // canvas size in css px (square)

  const shade = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
    return `rgb(${ch(n >> 16)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
  };

  // one bead of piped cream: soft and glossy, lightly shaded at the edge
  function dollop(x, y, r, c, lift = 0) {
    // light from the top-left: a single-centre gradient offset towards it
    const hx = x - r * 0.32, hy = y - r * 0.36;
    const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 1.45);
    g.addColorStop(0, shade(c, 0.18 + lift));
    g.addColorStop(0.45, shade(c, lift));
    g.addColorStop(1, shade(c, -0.1 + lift));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // one soft shadow under a whole swirl or line, cast before the cream
  function shadowUnder(draw, r, c) {
    ctx.save();
    ctx.shadowColor = 'rgba(110, 60, 70, 0.28)';
    ctx.shadowBlur = r * 0.9;
    ctx.shadowOffsetY = r * 0.35;
    ctx.fillStyle = c;
    ctx.strokeStyle = c;
    draw();
    ctx.restore();
  }

  // a piped swirl: cream spiralling inwards and rising to a soft peak
  function swirl(x, y, r, c) {
    shadowUnder(() => { ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, Math.PI * 2); ctx.fill(); }, r, c);
    const n = 26;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = t * Math.PI * 2 * 1.6;
      const d = r * 0.58 * (1 - t);
      dollop(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.42 - 0.18 * t), c, t * 0.06);
    }
  }

  // a piped line: beads of cream along the path
  function line(points, r, c) {
    shadowUnder(() => {
      ctx.lineWidth = r * 1.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (points.length === 1) ctx.lineTo(points[0][0] + 0.1, points[0][1]);
      ctx.stroke();
    }, r, c);
    let acc = 0;
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];
      if (i > 0) {
        const [px, py] = points[i - 1];
        const seg = Math.hypot(x - px, y - py);
        const step = r * 0.6;
        for (let t = step - acc; t <= seg; t += step) {
          dollop(px + ((x - px) * t) / seg, py + ((y - py) * t) / seg, r, c);
        }
        acc = (acc + seg) % step;
      } else dollop(x, y, r, c);
    }
  }

  function drawStroke(s) {
    const r = S * 0.026 * s.size;
    const pts = s.points.map(([u, v]) => [u * S, v * S]);
    if (s.swirl) swirl(pts[0][0], pts[0][1], r * 2.1, s.color);
    else line(pts, r, s.color);
  }

  function redraw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    if (cake.complete && cake.naturalWidth) {
      const k = S / Math.max(cake.naturalWidth, cake.naturalHeight);
      const w = cake.naturalWidth * k, h = cake.naturalHeight * k;
      ctx.drawImage(cake, (S - w) / 2, (S - h) / 2, w, h);
    }
    for (const s of strokes) drawStroke(s);
    if (current) drawStroke(current);
  }

  function resize() {
    S = canvas.clientWidth || 300;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(S * dpr);
    canvas.height = Math.round(S * dpr);
    redraw();
  }

  // only pipe onto the cake top (a circle inside the board)
  const onCake = (u, v) => Math.hypot(u - 0.5, v - 0.5) < 0.42;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };

  canvas.addEventListener('pointerdown', (e) => {
    const [u, v] = pos(e);
    if (!onCake(u, v)) return;
    canvas.setPointerCapture(e.pointerId);
    current = { color, size, points: [[u, v]], swirl: true, x0: e.clientX, y0: e.clientY };
    redraw();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current) return;
    const [u, v] = pos(e);
    if (current.swirl && Math.hypot(e.clientX - current.x0, e.clientY - current.y0) > 8) current.swirl = false;
    if (!current.swirl && onCake(u, v)) {
      const [lu, lv] = current.points[current.points.length - 1];
      if (Math.hypot(u - lu, v - lv) > 0.004) current.points.push([u, v]);
      redraw();
    }
  });
  const finish = () => {
    if (!current) return;
    strokes.push(current);
    current = null;
    redraw();
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  // let a finger on the cake decorate instead of scrolling the page
  canvas.style.touchAction = 'none';

  const pick = (sel, btn) => {
    station.querySelectorAll(sel).forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };
  station.querySelectorAll('.cake-color').forEach((b) =>
    b.addEventListener('click', () => { color = b.dataset.color; pick('.cake-color', b); }));
  station.querySelectorAll('.cake-size').forEach((b) =>
    b.addEventListener('click', () => { size = parseFloat(b.dataset.size); pick('.cake-size', b); }));
  station.querySelector('.cake-undo').addEventListener('click', () => { strokes.pop(); redraw(); });
  station.querySelector('.cake-clear').addEventListener('click', () => { strokes.length = 0; redraw(); });

  cake.addEventListener('load', redraw);
  new ResizeObserver(resize).observe(canvas);
  resize();

  // for testing
  window.__cake = { get strokes() { return strokes.length; } };
}
