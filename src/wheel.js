// The "selected work" wheel: cards sit on a curved wheel in 3D. The front
// card faces you and its neighbours curve away to either side. Spin it with
// the arrows, the dots, by dragging or swiping, with the arrow keys, or by
// tapping a side card. Used by the market dashboard and competitions.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wheels = new Map();

export function refreshWheel(root) {
  const w = wheels.get(root);
  if (w) w.rebuild();
}

function setup(root) {
  const stage = root.querySelector('.wheel-stage');
  const track = root.querySelector('.wheel-track');
  const dots = root.querySelector('.wheel-dots');
  let cards = [];
  let index = 0;
  let drag = null; // { x0, d } while dragging
  const STEP = 30; // degrees between neighbouring cards

  // big enough that neighbours curve away behind the front card instead of
  // cutting through it: R > (w/2 (1 + cos θ) + gap) / sin θ
  function radius() {
    const w = cards[0]?.offsetWidth || 400;
    const t = (STEP * Math.PI) / 180;
    return (w * 0.5 * (1 + Math.cos(t)) + w * 0.06) / Math.sin(t);
  }

  function layout(offset = 0) {
    const R = radius();
    let tallest = 0;
    cards.forEach((c, k) => {
      const d = k - index - offset;
      const ad = Math.abs(d);
      c.style.transform = `translate(-50%, 0) translateZ(${-R}px) rotateY(${d * STEP}deg) translateZ(${R}px)`;
      c.style.opacity = String(Math.max(0, 1 - Math.max(0, ad - 0.4) * 0.38));
      c.style.zIndex = String(100 - Math.round(ad * 10));
      c.style.visibility = ad > 2.6 ? 'hidden' : 'visible';
      const front = ad < 0.5;
      // a card arriving at the front gives a little wiggle
      if (front && !c.classList.contains('is-front') && offset === 0 && !reduced) {
        c.classList.remove('pop');
        void c.offsetWidth;
        c.classList.add('pop');
      }
      c.classList.toggle('is-front', front);
      c.setAttribute('aria-hidden', String(!front));
      c.inert = !front;
      tallest = Math.max(tallest, c.offsetHeight);
    });
    stage.style.height = `${tallest + 24}px`;
    [...dots.children].forEach((b, k) => {
      const on = k === index;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  function go(i) {
    index = Math.max(0, Math.min(cards.length - 1, i));
    layout();
  }

  // data-uniform: every card gets the height of the tallest one
  function equalize() {
    if (!root.hasAttribute('data-uniform')) return;
    cards.forEach((c) => (c.style.height = ''));
    const h = Math.max(0, ...cards.map((c) => c.offsetHeight));
    cards.forEach((c) => (c.style.height = `${h}px`));
  }

  function rebuild() {
    cards = [...track.querySelectorAll('.wheel-card')];
    equalize();
    dots.innerHTML = '';
    cards.forEach((c, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wheel-dot';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', c.getAttribute('aria-label') || c.querySelector('h3')?.textContent || `Card ${k + 1}`);
      b.addEventListener('click', () => go(k));
      dots.appendChild(b);
      // tapping a side card brings it to the front
      c.addEventListener('click', (e) => {
        if (!c.classList.contains('is-front') && !drag?.moved) {
          e.preventDefault();
          go(k);
        }
      }, true);
    });
    index = Math.min(index, Math.max(0, cards.length - 1));
    layout();
  }

  root.querySelector('.wheel-prev').addEventListener('click', () => go(index - 1));
  root.querySelector('.wheel-next').addEventListener('click', () => go(index + 1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { go(index - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { go(index + 1); e.preventDefault(); }
  });

  // drag / swipe to spin (horizontal only, so vertical scrolling still works)
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, button, svg')) return;
    drag = { x0: e.clientX, y0: e.clientY, d: 0, moved: false, id: e.pointerId };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - drag.y0)) {
      drag.moved = true;
      stage.setPointerCapture(e.pointerId);
      root.classList.add('is-dragging');
    }
    if (drag.moved) {
      drag.d = -dx / (cards[0]?.offsetWidth || 400) * 1.4;
      layout(drag.d);
    }
  });
  const end = () => {
    if (!drag) return;
    const d = drag.d;
    const moved = drag.moved;
    root.classList.remove('is-dragging');
    setTimeout(() => (drag = null), 0);
    if (moved) go(index + Math.round(d));
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  // horizontal trackpad swipes
  let wheelAcc = 0, wheelT = 0;
  stage.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    wheelAcc += e.deltaX;
    const now = performance.now();
    if (Math.abs(wheelAcc) > 60 && now - wheelT > 350) {
      go(index + Math.sign(wheelAcc));
      wheelAcc = 0;
      wheelT = now;
    }
  }, { passive: false });

  if (reduced) root.classList.add('is-reduced');
  new ResizeObserver(() => { equalize(); layout(); }).observe(stage);
  wheels.set(root, { rebuild });
  rebuild();
}

document.querySelectorAll('[data-wheel]').forEach(setup);
