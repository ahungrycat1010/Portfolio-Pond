// Footer lilies: while the cursor is over the footer (or after a tap on
// touch), the watering can pours continuously and the lilies grow a little
// at a time. Fully grown, the can leaves and the vase leads back up.
const vase = document.querySelector('[data-lily]');

if (vase) {
  const footer = vase.closest('footer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GROW_MS = reduced ? 1 : 4200; // pouring time to fully grow
  let g = 0; // growth, 0 to 1
  let pouring = false;
  let touchPour = false;
  let last = 0;
  let raf = 0;

  const paint = () => vase.style.setProperty('--g', g.toFixed(4));

  const tick = (t) => {
    const dt = last ? t - last : 16;
    last = t;
    if (pouring) {
      g = Math.min(1, g + dt / GROW_MS);
      paint();
      if (g >= 1) {
        stop();
        vase.classList.add('grown');
        return;
      }
    }
    raf = pouring ? requestAnimationFrame(tick) : 0;
  };

  const start = () => {
    if (g >= 1 || pouring) return;
    pouring = true;
    vase.classList.add('watering');
    last = 0;
    if (!raf) raf = requestAnimationFrame(tick);
  };

  function stop() {
    pouring = false;
    vase.classList.remove('watering');
  }

  footer.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') start(); });
  footer.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !touchPour) stop(); });
  vase.addEventListener('focus', () => { touchPour = true; start(); });

  // on touch, a tap starts the pour, which runs until the lilies are grown;
  // once grown, the next tap goes back up
  vase.addEventListener('click', (e) => {
    if (!vase.classList.contains('grown')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      touchPour = true;
      start();
    }
  }, true);

  // reset when the footer leaves the screen, so it can be watered again
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      stop();
      touchPour = false;
      g = 0;
      paint();
      vase.classList.remove('grown');
    }
  }).observe(footer);

  paint();
}
