// Footer lilies.
// Desktop: inside the footer the cursor becomes a watering can that glides
// after the pointer. Holding it over the vase pours a steady stream and the
// lilies grow a little at a time; clicking (left or right) anywhere in the
// footer spills a splash of water there.
// Touch: a tap on the vase starts the pour, which runs until they are grown.
// Fully grown, the vase leads back up to the pond.
const vase = document.querySelector('[data-lily]');

if (vase) {
  const footer = vase.closest('footer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const GROW_MS = reduced ? 1 : 4200;
  let g = 0;
  let pouring = false;
  let last = 0;
  let raf = 0;

  // ---------------------------------------------------------- can cursor
  const can = document.createElement('div');
  can.className = 'can-cursor';
  can.setAttribute('aria-hidden', 'true');
  can.innerHTML = '<img src="./pond/footer-can.webp" alt="" width="443" height="420" /><span class="cc-stream"></span><span class="cc-drops"><i></i><i></i><i></i><i></i></span>';
  document.body.appendChild(can);

  const paint = () => vase.style.setProperty('--g', g.toFixed(4));

  const growTick = (t) => {
    const dt = last ? Math.min(t - last, 50) : 16;
    last = t;
    if (pouring && g < 1) {
      g = Math.min(1, g + dt / GROW_MS);
      paint();
      if (g >= 1) {
        vase.classList.add('grown');
        stopPour();
      }
    }
    raf = pouring ? requestAnimationFrame(growTick) : 0;
  };

  const startPour = () => {
    if (g >= 1 || pouring) return;
    pouring = true;
    vase.classList.add('watering');
    footer.classList.add('pouring');
    can.classList.add('pour');
    last = 0;
    if (!raf) raf = requestAnimationFrame(growTick);
  };

  function stopPour() {
    pouring = false;
    vase.classList.remove('watering');
    footer.classList.remove('pouring');
    can.classList.remove('pour');
  }

  let inside = false;
  let tx = 0, ty = 0; // pointer
  let x = 0, y = 0;   // can (the spout tip), gliding after the pointer
  let tilt = 0;
  let follow = 0;

  const overVase = () => {
    const r = vase.getBoundingClientRect();
    return x > r.left - 10 && x < r.right + 30 && y > r.top - 40 && y < r.bottom - 40;
  };

  const followTick = () => {
    const k = reduced ? 1 : 0.22;
    const vx = (tx - x) * k;
    x += vx;
    y += (ty - y) * k;
    const pourNow = overVase() && g < 1;
    if (pourNow) startPour(); else if (pouring) stopPour();
    const want = (pourNow ? -32 : -6) + Math.max(-14, Math.min(14, vx * 0.9));
    tilt += (want - tilt) * (reduced ? 1 : 0.18);
    can.style.transform = `translate(${x}px, ${y}px) rotate(${tilt.toFixed(2)}deg)`;
    can.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`);
    follow = inside ? requestAnimationFrame(followTick) : 0;
  };

  const enter = (e) => {
    if (!fine.matches || e.pointerType !== 'mouse') return;
    inside = true;
    tx = x = e.clientX;
    ty = y = e.clientY;
    footer.classList.add('can-mode');
    can.classList.add('on');
    if (!follow) follow = requestAnimationFrame(followTick);
  };

  const leave = () => {
    inside = false;
    footer.classList.remove('can-mode');
    can.classList.remove('on');
    if (pouring) stopPour();
  };

  footer.addEventListener('pointerenter', enter);
  footer.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave(); });
  footer.addEventListener('pointermove', (e) => {
    if (!inside) { enter(e); return; }
    tx = e.clientX;
    ty = e.clientY;
  });

  // a click, left or right, spills a splash of water where the spout is
  const spill = (cx, cy) => {
    const r = footer.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'spill';
    s.style.left = `${cx - r.left}px`;
    s.style.top = `${cy - r.top}px`;
    s.innerHTML = '<i></i><i></i><i></i><i></i><i></i><b></b>';
    footer.appendChild(s);
    can.classList.remove('tip');
    void can.offsetWidth;
    can.classList.add('tip');
    setTimeout(() => s.remove(), 1400);
  };

  footer.addEventListener('pointerdown', (e) => {
    if (!inside || e.pointerType !== 'mouse') return;
    if (e.button === 0 || e.button === 2) spill(e.clientX, e.clientY);
  });
  footer.addEventListener('contextmenu', (e) => { if (inside) e.preventDefault(); });

  // ---------------------------------------------------------- touch
  vase.addEventListener('click', (e) => {
    if (!vase.classList.contains('grown')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!inside) startPour();
    }
  }, true);

  // reset when the footer leaves the screen, so it can be watered again
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      stopPour();
      g = 0;
      paint();
      vase.classList.remove('grown');
    }
  }).observe(footer);

  paint();
}
