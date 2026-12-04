// Light/dark theme. The class on <html> is set before first paint by a small script in index.html.
// Switching sweeps the new theme across the page from the toggle's side with a ragged ink edge:
// splatter, drips and paper flecks, like ink brushed over paper. How it works: we paint a wide mask
// (transparent | ragged ink band | solid) on a canvas, put it on the new view (View Transitions API),
// and slide it across. Browsers without View Transitions, and reduced-motion users, switch instantly.

const DURATION = 1500;

// Smooth 1D noise: a few sine waves of unrelated frequencies, so the edge never looks periodic.
const wobble = (y, seed) =>
  Math.sin(y * 0.011 + seed) * 0.5 + Math.sin(y * 0.029 + seed * 2.1) * 0.3 + Math.sin(y * 0.071 + seed * 3.7) * 0.2;

// Mask, in CSS px: [vw transparent][band of ragged ink][vw solid]. Solid = new theme shows.
function paintMask(vw, vh, fromRight) {
  const band = Math.round(vw * 0.7);
  const W = vw * 2 + band, s = 0.5; // half resolution: the edge is rough anyway, and it keeps the image small
  const c = document.createElement('canvas');
  c.width = Math.ceil(W * s); c.height = Math.ceil(vh * s);
  const g = c.getContext('2d');
  g.scale(s, s);
  g.fillStyle = '#000';
  const seed = Math.random() * 100, rnd = Math.random;
  const edgeX = vw + band * 0.6; // ink front; every mark below stays inside the band, so start/end frames are clean

  const front = (y) => edgeX + wobble(y, seed) * band * 0.15;
  const blob = (x, y, r) => { // an ink drop: a few overlapping circles, so it isn't a perfect dot
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r, r * (0.5 + rnd() * 0.5), 0, 7); g.fill(); }
  };
  // 1. Main ink body: one shape whose edge wobbles slowly and frays finely.
  g.beginPath(); g.moveTo(W, 0);
  for (let y = 0; y <= vh; y += 4) g.lineTo(front(y) - rnd() * 14, y);
  g.lineTo(W, vh); g.fill();
  // 2. Drag streaks: thin tapered lines shooting ahead of the front, like a dry brush.
  for (let i = 0; i < vh / 18; i++) {
    const y = rnd() * vh, len = band * (0.05 + rnd() * 0.28), h = 1 + rnd() * 4, x = front(y);
    g.beginPath(); g.moveTo(x + 10, y - h); g.lineTo(x - len, y); g.lineTo(x + 10, y + h); g.fill();
  }
  // 3. Splatter ahead of the front: many tiny specks, a few big drops, thinning out with distance.
  for (let i = 0; i < 420; i++) {
    const d = Math.pow(rnd(), 1.8) * band * 0.42, y = rnd() * vh;
    const r = Math.min(Math.pow(rnd(), 3) * 16 * (1 - d / band) + 0.8, 12);
    blob(front(y) - d, y, r);
  }
  // 4. Paper flecks: small holes left inside the ink just behind the front.
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 160; i++) {
    const d = Math.pow(rnd(), 1.8) * band * 0.18, y = rnd() * vh;
    blob(front(y) + d, y, 1 + Math.pow(rnd(), 2) * 9);
  }

  if (!fromRight) { // mirror so the solid side faces the toggle
    const m = document.createElement('canvas');
    m.width = c.width; m.height = c.height;
    const mg = m.getContext('2d');
    mg.scale(-1, 1); mg.drawImage(c, -c.width, 0);
    return { url: m.toDataURL(), W };
  }
  return { url: c.toDataURL(), W };
}

export const isDark = () => document.documentElement.classList.contains('dark');

export function toggleTheme(event) {
  const next = !isDark();
  const apply = () => {
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();

  const vw = innerWidth, vh = innerHeight;
  const fromRight = (event?.clientX ?? vw) > vw / 2;
  const { url, W } = paintMask(vw, vh, fromRight);
  const root = document.documentElement.style;
  root.setProperty('--vt-mask', `url(${url})`);
  root.setProperty('--vt-mask-size', `${W}px ${vh}px`);
  // Start with the transparent part over the screen, end with the solid part over it.
  const hidden = fromRight ? '0px 0px' : `${vw - W}px 0px`;
  const shown = fromRight ? `${vw - W}px 0px` : '0px 0px';
  root.setProperty('--vt-mask-pos', hidden);

  const t = document.startViewTransition(apply);
  t.ready.then(() => {
    document.documentElement.animate(
      { maskPosition: [hidden, shown], WebkitMaskPosition: [hidden, shown] },
      { duration: DURATION, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards', pseudoElement: '::view-transition-new(root)' },
    );
  });
  t.finished.finally(() => ['--vt-mask', '--vt-mask-size', '--vt-mask-pos'].forEach((p) => root.removeProperty(p)));
}
