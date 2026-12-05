import { useEffect, useRef } from 'react';

// Illustrates the tagline: a crowd of people walks in from the left and right along the bottom of
// the page into one lime dot in the middle (the FOMO logo dot). Each one fades out over the last two
// steps and the dot pulses: the whole internship, in one place.
// People: Open Peeps by Pablo Stanley (CC0, openpeeps.com), one sprite sheet in /public/peeps.png.
// Animation is our own canvas code. Reduced motion: one still frame.
const SHEET = { src: '/peeps.png', cols: 15, rows: 7 };
// Left out: knives, eye patches, fangs, one/three-eyed faces and grimaces. Friendly people only.
const SKIP = new Set([0, 5, 7, 9, 17, 21, 30, 53, 58, 60, 61, 72, 83, 84, 89, 92, 93, 97, 100, 101, 104]);
const FRIENDLY = Array.from({ length: SHEET.cols * SHEET.rows }, (_, i) => i).filter((i) => !SKIP.has(i));
const ROWS = [ // back to front: how far up the baseline sits, size, brightness, how many people
  { lift: 0.13, scale: 0.55, alpha: 0.45, count: 14 },
  { lift: 0.06, scale: 0.75, alpha: 0.7, count: 12 },
  { lift: -0.02, scale: 1, alpha: 1, count: 10 },
];
const LIME = '#c6f432';

// A lime copy of a sprite: white parts turn lime, black lines stay black.
function limeVersion(img, sx, sy, sw, sh) {
  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const g = c.getContext('2d');
  g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = LIME; g.fillRect(0, 0, sw, sh);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}

export default function CrowdGather({ className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const img = new Image();
    let dot = { x: 0, y: 0, r: 0 };
    let w = 0, h = 0, people = [], pulse = 0, raf = 0, last = 0, sw = 0, sh = 0, alive = true;
    const limes = new Map();

    const spawn = (row, mid) => {
      const fromLeft = Math.random() < 0.5;
      const sprite = FRIENDLY[Math.floor(Math.random() * FRIENDLY.length)];
      const size = (h * 0.3) * row.scale;                    // drawn height
      const p = { row, sprite, size, fromLeft, lime: Math.random() < 0.07,
        speed: (45 + Math.random() * 35) * row.scale, phase: Math.random() * 6.3,
        x: fromLeft ? -size : w + size };
      if (mid) p.x += (w / 2 - p.x) * Math.random() * 0.9; // start part-way in, so the page never opens empty
      return p;
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      dot = { x: w / 2, y: h * 0.9, r: Math.max(12, h * 0.018) };
      people = ROWS.flatMap((row) => Array.from({ length: row.count }, () => spawn(row, true)));
    };

    const draw = (p) => {
      const { row } = p;
      const dw = p.size * (sw / sh);
      const bob = still ? 0 : Math.abs(Math.sin(p.phase)) * p.size * 0.035; // hop on each step
      const base = h * (1 - row.lift);
      // Fade out over the last two steps before the dot; gone when they reach it.
      const fade = Math.min(Math.abs(dot.x - p.x) / (p.size * 0.55), 1);
      g.save();
      g.globalAlpha = row.alpha * fade * fade; // squared: a soft, gradual fade
      g.translate(p.x, base - p.size * 0.9 - bob);
      g.rotate(still ? 0 : Math.sin(p.phase) * 0.03);
      if (!p.fromLeft) g.scale(-1, 1); // face the way they walk
      const sx = (p.sprite % SHEET.cols) * sw, sy = Math.floor(p.sprite / SHEET.cols) * sh;
      if (p.lime) {
        if (!limes.has(p.sprite)) limes.set(p.sprite, limeVersion(img, sx, sy, sw, sh));
        g.drawImage(limes.get(p.sprite), -dw / 2, 0, dw, p.size);
      } else g.drawImage(img, sx, sy, sw, sh, -dw / 2, 0, dw, p.size);
      g.restore();
    };

    const frame = (now) => {
      if (!alive) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0; last = now;
      g.clearRect(0, 0, w, h);
      for (const row of ROWS) {
        for (const p of people) {
          if (p.row !== row) continue;
          if (!still) {
            const dir = p.fromLeft ? 1 : -1;
            p.x += dir * p.speed * dt; p.phase += p.speed * dt * 0.09;
            if ((w / 2 - p.x) * dir <= 0) { p.dead = true; pulse = 1; } // reached the dot: gone
          }
          draw(p);
        }
      }
      // The one place: the lime logo dot, in front of the crowd, swelling as each person arrives.
      pulse *= 0.93;
      const r = dot.r * (1 + pulse * 0.35);
      const glow = g.createRadialGradient(dot.x, dot.y, 0, dot.x, dot.y, r * 4);
      glow.addColorStop(0, 'rgba(198,244,50,0.5)'); glow.addColorStop(1, 'rgba(198,244,50,0)');
      g.globalAlpha = 1;
      g.fillStyle = glow; g.beginPath(); g.arc(dot.x, dot.y, r * 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = LIME; g.beginPath(); g.arc(dot.x, dot.y, r, 0, Math.PI * 2); g.fill();
      if (!still) {
        people = people.map((p) => (p.dead ? spawn(p.row, false) : p));
        raf = requestAnimationFrame(frame);
      }
    };

    img.onload = () => {
      sw = img.naturalWidth / SHEET.cols; sh = img.naturalHeight / SHEET.rows;
      resize();
      requestAnimationFrame(frame);
    };
    img.src = SHEET.src;
    const ro = new ResizeObserver(() => { if (sw) { resize(); if (still) frame(performance.now()); } });
    ro.observe(canvas);
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
