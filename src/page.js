// The floating arrow pinned to the bottom of the screen: it steps down
// through the sections, and at the bottom of the page turns around to take
// you back up to the pond.
const down = document.getElementById('down');
const stops = ['projects', 'market-views', 'beyond-finance'].map((id) => document.getElementById(id));

function nextStop() {
  const edge = innerHeight * 0.35; // a section counts as "reached" once its top passes here
  return stops.find((s) => s.getBoundingClientRect().top > edge) || null;
}

const atEnd = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
let upMode = false;

down.addEventListener('click', () => {
  if (upMode) {
    document.getElementById('top').scrollIntoView({ block: 'start' });
    return;
  }
  const target = nextStop();
  if (target) target.scrollIntoView({ block: 'start' });
  else scrollTo({ top: document.documentElement.scrollHeight });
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
