import { useEffect, useRef } from 'react';

// A slow 3D landscape: a noise height-field seen in perspective, lit from above, black with lime highlights.
// Plain WebGL (no library). Falls back to a CSS gradient if WebGL is missing; draws one still frame for reduced motion.
const FRAG = `
precision mediump float;
uniform vec2 r;
uniform float t;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int k = 0; k < 4; k++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
float height(vec2 uv) { return fbm(uv + 0.6 * fbm(uv * 0.7 + t * 0.03)); }

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * r) / r.y;
  float horizon = 0.18;
  vec3 ink = vec3(0.04);
  vec3 lime = vec3(0.776, 0.957, 0.196);
  if (p.y > horizon - 0.002) {
    // Sky: black, with a faint lime glow sitting on the horizon.
    float glow = exp(-(p.y - horizon) * 9.0);
    gl_FragColor = vec4(ink + lime * 0.18 * glow, 1.0);
    return;
  }
  float depth = 0.35 / (horizon - p.y);          // perspective: rows near the horizon are far away
  vec2 uv = vec2(p.x * depth, depth) + vec2(0.0, t * 0.06);
  float h = height(uv);
  vec2 e = vec2(0.02, 0.0);
  vec3 n = normalize(vec3(height(uv - e.xy) - height(uv + e.xy), 0.035, height(uv - e.yx) - height(uv + e.yx)) * 1.0);
  float light = max(dot(n, normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
  vec3 col = mix(ink, vec3(0.13, 0.17, 0.05), smoothstep(0.25, 0.85, h));
  col += lime * pow(light, 4.0) * 0.45;           // lime catches the ridges
  vec2 g = abs(fract(uv * vec2(3.0, 1.5)) - 0.5);  // perspective grid: the strongest depth cue
  col += lime * smoothstep(0.46, 0.5, max(g.x, g.y)) * 0.18;
  float fog = clamp(depth * 0.055, 0.0, 1.0);      // fade into the dark far away
  col = mix(col, ink + lime * 0.05, fog);
  gl_FragColor = vec4(col, 1.0);
}`;

const VERT = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';

export default function TerrainBackground({ className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!gl) { canvas.dataset.fallback = 'true'; return; }

    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.dataset.fallback = 'true'; return; }
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one triangle covers the screen
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, 'r');
    const uT = gl.getUniformLocation(prog, 't');

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();
    const draw = () => {
      // Cap resolution: the effect is soft, so 1x-1.5x pixels look the same and cost far less.
      const dpr = Math.min(devicePixelRatio, 1.5);
      const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(uR, w, h);
      gl.uniform1f(uT, still ? 20 : (performance.now() - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) raf = requestAnimationFrame(draw); // rAF pauses by itself in background tabs
    };
    draw();
    const onResize = () => still && draw();
    addEventListener('resize', onResize);
    // No loseContext() here: React's dev double-mount reuses this canvas, and a lost context can't be revived.
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize); gl.deleteProgram(prog); };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`terrain-bg ${className}`} />;
}
