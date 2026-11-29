// Content reveal: as parts of the page enter the viewport they fade in and
// drift upward, one after another. Elements that arrive together (a row of
// cards, a list) are staggered in reading order.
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
  '.subhead',
  '.decision',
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

const io = enabled
  ? new IntersectionObserver(
      (entries) => {
        const arriving = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        arriving.forEach((el, i) => {
          el.style.setProperty('--reveal-delay', `${Math.min(i, MAX_STEPS) * STEP_MS}ms`);
          io.unobserve(el);
        });
        // wait a frame so the hidden starting state is painted, then reveal
        requestAnimationFrame(() => requestAnimationFrame(() => arriving.forEach((el) => el.classList.add('in'))));
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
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
    if (!enabled || instant) el.classList.add('in');
    else io.observe(el);
  });
}

reveal();
