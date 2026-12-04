// Light/dark theme. The class on <html> is set before first paint by a small script in index.html.
// Switching reveals the new theme through a shape that spreads from the toggle with a wavy, moving
// edge, like ink running across paper (View Transitions API + an animated clip-path polygon).
// Browsers without View Transitions, and people who prefer reduced motion, get an instant switch.

const POINTS = 180;   // points around the edge
const FRAMES = 60;    // keyframes; the browser interpolates between them
const DURATION = 1700;

// One frame of the ink edge: a circle of radius R whose edge is pushed in and out by four
// waves travelling around it at different speeds, so the outline keeps rolling as it grows.
function frame(x, y, R, t) {
  const pts = [];
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    const wave = 0.09 * Math.sin(4 * a + 9 * t) + 0.06 * Math.sin(9 * a - 13 * t + 1)
      + 0.035 * Math.sin(15 * a + 21 * t + 2) + 0.018 * Math.sin(29 * a - 30 * t + 4); // big swells plus small ripples
    const r = R * (1 + wave);
    pts.push(`${(x + r * Math.cos(a)).toFixed(1)}px ${(y + r * Math.sin(a)).toFixed(1)}px`);
  }
  return `polygon(${pts.join(',')})`;
}

export const isDark = () => document.documentElement.classList.contains('dark');

export function toggleTheme(event) {
  const next = !isDark();
  const apply = () => {
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();

  const x = event?.clientX ?? innerWidth - 40, y = event?.clientY ?? 28;
  // Big enough that even the wave troughs (about 20% in) cover the farthest corner.
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.3;
  const keyframes = Array.from({ length: FRAMES + 1 }, (_, k) => {
    const p = k / FRAMES;
    const grow = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // slow start, fast middle, soft finish
    return { clipPath: frame(x, y, Math.max(grow * end, 0.5), p * 1.6) };
  });
  document.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate(keyframes, { duration: DURATION, easing: 'linear', pseudoElement: '::view-transition-new(root)' });
  });
}
