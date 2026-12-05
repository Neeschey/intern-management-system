// Light/dark theme. The class on <html> is set before first paint by a small script in index.html.
//
// Switching (matched frame by frame to the reference reel): the new theme bursts out of the toggle
// as a splash with radiating spikes, spreads across the page with a torn, marbled ink edge, and the
// last of the old theme breaks into streaky ribbons in the far corner. About 2.2s.
//
// How: one "arrival time" per pixel (distance from the toggle, pushed around by streaky + marbled
// noise) is turned into 40 mask frames, packed into one sprite sheet. The sheet is the CSS mask of
// the new view (View Transitions API) and steps through its frames like a flip book. It is painted
// ahead of time when the browser is idle. No View Transitions, or reduced motion: instant switch.

const DURATION = 2450;
// Share of the page already switched, read off the reference recording at 0, 0.14, 0.33 ... 2.45s.
// Fast burst, then a long tail where the last ribbons of the old theme linger.
const COVER = [[0, 0], [0.057, 0.12], [0.135, 0.25], [0.216, 0.4], [0.294, 0.55], [0.371, 0.65], [0.449, 0.72],
  [0.531, 0.8], [0.608, 0.85], [0.686, 0.88], [0.763, 0.92], [0.845, 0.95], [0.922, 0.98], [1, 1]];
const coverAt = (p) => { let i = 1; while (COVER[i][0] < p) i++; const [p0, c0] = COVER[i - 1], [p1, c1] = COVER[i]; return c0 + ((c1 - c0) * (p - p0)) / (p1 - p0); };
const FRAMES = 40, COLS = 5, ROWS = 8;
const TARGET_PX = 150000; // pixels per frame: enough for a crisp-looking ink edge, cheap to paint

// Value-noise fbm on a random 256x256 grid.
function makeFbm() {
  const grid = Float32Array.from({ length: 65536 }, Math.random);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const i0 = xi & 255, i1 = (xi + 1) & 255, j0 = (yi & 255) << 8, j1 = ((yi + 1) & 255) << 8;
    const p = grid[j0 + i0], q = grid[j0 + i1], r = grid[j1 + i0], s = grid[j1 + i1];
    return p + (q - p) * ux + (r - p) * uy + (p - q - r + s) * ux * uy;
  };
  return (x, y) => {
    let v = 0, amp = 0.5;
    for (let k = 0; k < 5; k++) { v += amp * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; amp *= 0.5; }
    return v; // about 0..1, mean 0.48
  };
}

const smooth = (e0, e1, x) => { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); };

// Where the switch is: the splash starts from its centre.
function origin() {
  const el = document.querySelector('[role="switch"]');
  if (!el) return { x: innerWidth - 40, y: 28 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function paint(vw, vh, o) {
  const s = Math.sqrt(TARGET_PX / (vw * vh));
  const fw = Math.round(vw * s), fh = Math.round(vh * s), n = fw * fh;
  const R = Math.max(Math.hypot(o.x, o.y), Math.hypot(vw - o.x, o.y), Math.hypot(o.x, vh - o.y), Math.hypot(vw - o.x, vh - o.y));
  const fbm = makeFbm();
  const toward = Math.atan2(vh / 2 - o.y, vw / 2 - o.x); // measure angles from here, so the atan2 seam points off-screen
  const T = new Float32Array(n), wisp = new Float32Array(n);
  let tmin = Infinity, tmax = -Infinity;
  for (let j = 0; j < fh; j++) {
    for (let i = 0; i < fw; i++) {
      const x = i / s - o.x, y = j / s - o.y, r = Math.hypot(x, y);
      let th = Math.atan2(y, x) - toward;
      th = Math.atan2(Math.sin(th), Math.cos(th));
      // Streaks: noise stretched along the radius (long) and squeezed across it (narrow), like
      // the splash spikes at the start and the torn ribbons at the end.
      const streak = fbm(r / (0.3 * R), (th * r) / (0.035 * R) + 50);
      // Marbling: domain-warped noise for the swirly torn edge.
      const nx = x / (0.14 * R), ny = y / (0.14 * R);
      const wx = fbm(nx, ny), wy = fbm(nx + 5.2, ny + 1.3);
      const marble = fbm(nx + 2 * wx, ny + 2 * wy);
      const t = r / R - 0.34 * (streak - 0.48) - 0.2 * (marble - 0.48);
      const k = j * fw + i;
      T[k] = t; wisp[k] = smooth(0.5, 0.72, fbm(nx * 3 + 2 * wx, ny * 3 + 2 * wy));
      if (t < tmin) tmin = t;
      if (t > tmax) tmax = t;
    }
  }
  const soft = 0.004, ahead = 0.05;
  const sorted = Float32Array.from(T).sort(); // threshold for "this share of pixels has switched"
  const sheet = new ImageData(fw * COLS, fh * ROWS), px = sheet.data;
  for (let f = 0; f < FRAMES; f++) {
    const p = f / (FRAMES - 1);
    const c = coverAt(p);
    const th = c <= 0 ? tmin - soft - ahead : c >= 1 ? tmax + soft : sorted[Math.floor(c * (n - 1))];
    const ox = (f % COLS) * fw, oy = Math.floor(f / COLS) * fh;
    for (let j = 0; j < fh; j++) {
      let d = ((oy + j) * fw * COLS + ox) * 4 + 3;
      for (let i = 0; i < fw; i++, d += 4) {
        const k = j * fw + i, t = T[k];
        let a = t < th - soft ? 1 : t > th + ahead ? 0 : smooth(th + soft, th - soft, t);
        // Thin see-through ink just ahead of the edge.
        if (a < 1 && t > th && t < th + ahead) a = Math.max(a, 0.55 * (1 - (t - th) / ahead) * wisp[k]);
        px[d] = a * 255;
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = fw * COLS; c.height = fh * ROWS;
  c.getContext('2d').putImageData(sheet, 0, 0);
  return { canvas: c, key: `${vw}x${vh}@${Math.round(o.x)},${Math.round(o.y)}` };
}

let ready = null;      // { url, key } for the current window size and switch position
let running = false;   // one switch at a time: a second click mid-way would cut the first one off
const keyNow = () => { const o = origin(); return `${innerWidth}x${innerHeight}@${Math.round(o.x)},${Math.round(o.y)}`; };
const whenIdle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 500));
const enabled = () => document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches;

function prepare() {
  const { canvas, key } = paint(innerWidth, innerHeight, origin());
  canvas.toBlob((b) => { if (ready?.url) URL.revokeObjectURL(ready.url); ready = { url: URL.createObjectURL(b), key }; });
}

// Called by Layout (the only screen with the switch), so the login page never pays for painting.
export const prepareThemeSwitch = () => { if (enabled()) whenIdle(prepare); };

export const isDark = () => document.documentElement.classList.contains('dark');

// Returns false if ignored (a switch is still running), so the caller knows not to flip its knob.
export function toggleTheme() {
  if (running) return false;
  const next = !isDark();
  const apply = () => {
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };
  if (!enabled()) { apply(); return true; }

  running = true;
  const run = (url) => {
    const vw = innerWidth, vh = innerHeight;
    const root = document.documentElement.style;
    root.setProperty('--vt-mask', `url(${url})`);
    root.setProperty('--vt-mask-size', `${vw * COLS}px ${vh * ROWS}px`);
    root.setProperty('--vt-mask-pos', '0px 0px'); // frame 0: nothing of the new theme yet
    // Flip book: jump frame to frame (step-end), never slide between them.
    const at = (f) => `${-(f % COLS) * vw}px ${-Math.floor(f / COLS) * vh}px`;
    const frames = Array.from({ length: FRAMES }, (_, f) => ({ offset: f / (FRAMES - 1), maskPosition: at(f), WebkitMaskPosition: at(f), easing: 'step-end' }));
    const t = document.startViewTransition(apply);
    t.ready.then(() => {
      document.documentElement.animate(frames, { duration: DURATION, fill: 'forwards', pseudoElement: '::view-transition-new(root)' });
    });
    t.finished.finally(() => {
      running = false;
      ['--vt-mask', '--vt-mask-size', '--vt-mask-pos'].forEach((p) => root.removeProperty(p));
      whenIdle(prepare); // fresh random ink for next time
    });
  };
  if (ready?.key === keyNow()) run(ready.url);
  else { // resized, or clicked before the idle paint: paint now (~0.1-0.2s), then go
    const { canvas } = paint(innerWidth, innerHeight, origin());
    canvas.toBlob((b) => run(URL.createObjectURL(b)));
  }
  return true;
}
