// Content reveal, in both scroll directions: as parts of the page enter the
// viewport they fade in and drift into place, one after another, and they
// fade out again as they leave. Scrolling down, things rise up from below;
// scrolling back up, they drift down from above. Elements that arrive
// together (a row of cards, a list) are staggered, nearest first.
// With prefers-reduced-motion, or without IntersectionObserver, everything
// is simply shown.

const SELECTORS = [
  '.welcome > *',
  '.section > .eyebrow',
  '.section > h2',
  '.section > .lede',
  '.markets-status',
  '.cards > *',
  '.industrials',
  '.slider',
  '.wheel',
  '.bf-text > *',
  '.cake-station',
  '.comp',
  '.chips li',
  '.footer',
].join(',');

const STEP_MS = 110; // gap between items in a sequence
const MAX_STEPS = 7;

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const supported = 'IntersectionObserver' in window;
const enabled = supported && !reduced;

if (enabled) document.documentElement.classList.add('reveal-ready');

const docOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

const io = enabled
  ? new IntersectionObserver(
      (entries) => {
        const fromBelow = [];
        const fromAbove = [];
        for (const e of entries) {
          const el = e.target;
          const mid = e.rootBounds ? (e.rootBounds.top + e.rootBounds.bottom) / 2 : innerHeight / 2;
          const above = e.boundingClientRect.top < mid;
          if (e.isIntersecting) {
            (above && el.dataset.from === 'above' ? fromAbove : fromBelow).push(el);
          } else if (el.classList.contains('in') || el.dataset.from === undefined) {
            // leaving (or starting off-screen): remember which side it is on,
            // so it returns from that side
            el.dataset.from = above ? 'above' : 'below';
            el.style.setProperty('--reveal-delay', '0ms');
            el.classList.remove('in');
          }
        }
        // nearest first: top-down when rising from below, bottom-up from above
        fromBelow.sort(docOrder);
        fromAbove.sort(docOrder).reverse();
        const arriving = [...fromBelow, ...fromAbove];
        fromBelow.forEach((el, i) => el.style.setProperty('--reveal-delay', `${Math.min(i, MAX_STEPS) * STEP_MS}ms`));
        fromAbove.forEach((el, i) => el.style.setProperty('--reveal-delay', `${Math.min(i, MAX_STEPS) * STEP_MS}ms`));
        // wait a frame so the hidden starting state is painted, then reveal
        if (arriving.length) {
          requestAnimationFrame(() => requestAnimationFrame(() => arriving.forEach((el) => el.classList.add('in'))));
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.1 },
    )
  : null;

/**
 * Register revealable elements under `root`. Pass `instant: true` for content
 * that is re-rendered in place (e.g. refreshed market data) so it doesn't
 * fade in a second time.
 */
export function reveal(root = document, { instant = false } = {}) {
  const els = root.querySelectorAll(SELECTORS);
  els.forEach((el) => {
    if (el.dataset.reveal !== undefined) return;
    el.dataset.reveal = '';
    if (!enabled) {
      el.classList.add('in');
      return;
    }
    if (instant) el.classList.add('in');
    io.observe(el);
  });
}

reveal();
