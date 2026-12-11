// The floating arrow pinned to the bottom of the screen: it steps down
// through the sections, and at the bottom of the page turns around to take
// you back up to the pond.
import { glideTo } from './scroll.js';

const down = document.getElementById('down');
const stops = ['projects', 'markets', 'competitions', 'beyond-finance'].map((id) => document.getElementById(id));

function nextStop() {
  const edge = innerHeight * 0.35; // a section counts as "reached" once its top passes here
  return stops.find((s) => s.getBoundingClientRect().top > edge) || null;
}

const atEnd = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
let upMode = false;

down.addEventListener('click', () => {
  if (upMode) {
    glideTo('top');
    return;
  }
  glideTo(nextStop() || 'bottom');
});

function update() {
  const up = !nextStop() && atEnd();
  if (up === upMode) return;
  upMode = up;
  down.classList.toggle('up', up);
  down.setAttribute('aria-label', up ? 'Back to the top of the page' : 'Scroll down to the next section');
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
// sections grow once market data loads, so re-check when the page changes size
new ResizeObserver(update).observe(document.body);
update();

// the sticky dashboard header highlights the section you are reading
const navLinks = [...document.querySelectorAll('.dashnav-links a')];
const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
// the current section is the last one whose top has passed the upper third
let spyQueued = false;
function spy() {
  spyQueued = false;
  let current = null;
  for (const id of byId.keys()) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top < innerHeight * 0.35) current = id;
  }
  navLinks.forEach((a) => a.classList.toggle('is-active', a === byId.get(current)));
}
addEventListener('scroll', () => {
  if (!spyQueued) {
    spyQueued = true;
    requestAnimationFrame(spy);
  }
}, { passive: true });
spy();
