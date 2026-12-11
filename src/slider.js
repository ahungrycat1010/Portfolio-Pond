// Sliding panels (projects, competitions): one panel is open wide and the
// others fold into slim strips. Tapping a strip slides it open while the
// rest glide shut, like Figma's smart animate. On phones the panels stack
// and open downwards. Keyboard: each strip is a button (Enter / Space).
for (const slider of document.querySelectorAll('[data-slider]')) {
  const slides = [...slider.querySelectorAll('.slide')];
  const open = (target) => {
    for (const s of slides) {
      const on = s === target;
      s.classList.toggle('is-open', on);
      s.querySelector('.slide-tab').setAttribute('aria-expanded', String(on));
    }
  };
  for (const s of slides) {
    s.querySelector('.slide-tab').addEventListener('click', () => open(s));
  }
}

// The open panel's content is laid out at its final width, so it doesn't
// squash and reflow while the panel slides open.
const fit = () => {
  for (const slider of document.querySelectorAll('[data-slider]')) {
    const n = slider.querySelectorAll('.slide').length;
    const cs = getComputedStyle(slider);
    const strip = parseFloat(cs.getPropertyValue('--strip')) || 84;
    const gap = parseFloat(cs.columnGap) || 12;
    slider.style.setProperty('--open-w', `${slider.clientWidth - (n - 1) * (strip + gap)}px`);
  }
};
new ResizeObserver(fit).observe(document.body);
fit();
