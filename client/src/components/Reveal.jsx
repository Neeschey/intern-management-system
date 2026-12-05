import { useEffect, useRef } from 'react';

// Text that arrives line by line: each line's words start spread out to the right and blurred,
// then slide together into place (CSS in index.css, .h-reveal). Screen readers get the plain sentence.
// swell: letters near the pointer grow wider and bolder, easing back as it moves away (Mona Sans width + weight axes).
export default function Reveal({ as: Tag = 'p', lines, accent, start = 0, className = '', swell = false }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!swell || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
    const chars = [...ref.current.querySelectorAll('.c')];
    const RADIUS = 180; // reach in px
    const now = chars.map(() => 0); // 0 = at rest, 1 = right under the pointer
    let px = -1e4, py = -1e4, raf = 0;
    const tick = () => {
      let moving = false;
      chars.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
        const k = Math.max(0, 1 - d / RADIUS);
        const target = k * k * (3 - 2 * k);
        now[i] += (target - now[i]) * 0.18; // ease toward it, so the swell trails the pointer softly
        if (Math.abs(target - now[i]) > 0.002) moving = true;
        c.style.fontVariationSettings = `"wdth" ${(100 + 25 * now[i]).toFixed(1)}, "wght" ${Math.round(600 + 220 * now[i])}`;
      });
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const move = (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('pointermove', move);
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [swell]);

  return (
    <Tag ref={ref} className={`h-reveal ${className}`} aria-label={lines.join(' ')}>
      {lines.map((line, l) => (
        <span key={l} className="block" aria-hidden="true">
          {line.split(' ').map((word, i) => (
            <span key={i}>
              <span className={`w ${word === accent ? 'text-lime' : ''}`} style={{ '--w': i, '--l': l + start }}>
                {swell ? [...word].map((ch, j) => <span key={j} className="c">{ch}</span>) : word}
              </span>{' '}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}
