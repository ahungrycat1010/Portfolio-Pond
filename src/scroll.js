// Smooth, floaty page scrolling with Lenis (https://github.com/darkroomengineering/lenis).
// - wheel and trackpad scrolling glide; touch keeps the phone's own native feel
// - section pills, "back to the pond" and the pinned arrow glide to their target
// - prefers-reduced-motion: Lenis turns smoothing off and jumps instantly
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
const GLIDE = { duration: 1.6, easing: easeOutQuart };
// sections land just below the sticky dashboard header
const NAV = { ...GLIDE, offset: -60 };

export const lenis = new Lenis({
  autoRaf: true,
  lerp: 0.085, // a touch softer than the default 0.1, to suit the calm pond
  anchors: NAV, // in-page links (#projects, #top, …) glide instead of jumping
  respectReducedMotion: true,
});

/** Glide to an element (or 'top'); used by the pinned arrow. */
export function glideTo(target) {
  lenis.scrollTo(target, target === 'top' ? GLIDE : NAV);
}
