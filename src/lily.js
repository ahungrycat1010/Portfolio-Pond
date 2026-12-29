// Footer lilies: hovering (or a first tap) brings the watering can, the
// water pours, and the lilies grow. Once grown, the vase leads back up.
const vase = document.querySelector('[data-lily]');

if (vase) {
  const footer = vase.closest('footer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = 0;

  const water = () => {
    if (vase.classList.contains('grown') || vase.classList.contains('watering')) return;
    vase.classList.add('watering');
    timer = setTimeout(() => {
      vase.classList.add('grown');
      vase.classList.remove('watering');
    }, reduced ? 0 : 1400);
  };

  footer.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') water(); });
  vase.addEventListener('focus', water);

  // on touch, the first tap waters; the tap after they have grown goes back up
  vase.addEventListener('click', (e) => {
    if (!vase.classList.contains('grown')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      water();
    }
  }, true);

  // reset when the footer leaves the screen, so it can be watered again
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      clearTimeout(timer);
      vase.classList.remove('watering', 'grown');
    }
  }).observe(footer);
}
