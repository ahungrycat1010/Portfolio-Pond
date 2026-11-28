// Page-level behaviour that works with or without WebGL: the floating
// "next section" arrow pinned to the bottom of the screen.
const down = document.getElementById('down');
const stops = ['projects', 'market-views', 'beyond-finance'].map((id) => document.getElementById(id));

function nextStop() {
  const edge = innerHeight * 0.35; // a section counts as "reached" once its top passes here
  return stops.find((s) => s.getBoundingClientRect().top > edge) || null;
}

down.addEventListener('click', () => {
  const target = nextStop();
  if (target) target.scrollIntoView({ block: 'start' });
});

// at the very bottom there is nowhere left to go, so the arrow bows out
function update() {
  const atEnd = !nextStop() && innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  down.classList.toggle('gone', atEnd);
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
update();
