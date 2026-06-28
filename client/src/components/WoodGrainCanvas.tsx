import { useEffect, useRef } from "react";

/**
 * WoodGrainCanvas — bold live-edge plank shader
 *
 * Technique: domain-warped ring noise
 *   1. fbm (3-octave) warp applied to UV coords
 *   2. sin(freq * length(warpedUV)) → concentric growth rings
 *   3. Power-sharpen ring edges → bold graphic banding
 *   4. High-contrast ramp: espresso #2B211A → walnut #5A4636 → brass #A8854E
 *   5. Quarter-sawn ray fleck scatter for richness
 *   6. Animated specular sheen band that rakes across grain every ~12s
 *   7. Left-third darker scrim for headline legibility
 *   8. Half-res framebuffer, ~30fps, prefers-reduced-motion freeze
 */

const VERT = `#version 300 es
precision mediump float;
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec2 v_uv;
out vec4 fragColor;
uniform float u_time;
uniform vec2 u_res;

// ── Noise helpers ──────────────────────────────────────────────────────────
float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i),            hash(i + vec2(1,0)), u.x),
    mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x),
    u.y
  ) * 2.0 - 1.0;
}

// 3-octave fbm
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p  = p * 2.1 + vec2(3.7, 1.3);
    a *= 0.5;
  }
  return v;
}

// ── Color ramp ─────────────────────────────────────────────────────────────
// 0 = deep espresso, 0.5 = walnut, 1 = warm brass
vec3 woodRamp(float t) {
  vec3 espresso = vec3(0.169, 0.129, 0.102); // #2B211A
  vec3 walnut   = vec3(0.353, 0.275, 0.212); // #5A4636
  vec3 brass    = vec3(0.659, 0.522, 0.306); // #A8854E
  if (t < 0.5) return mix(espresso, walnut, t * 2.0);
  return mix(walnut, brass, (t - 0.5) * 2.0);
}

void main() {
  vec2 uv = v_uv;
  // Aspect-correct UV so grain is horizontal (live-edge plank feel)
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  // Very slow breathing warp (speed ~0.01 so it feels alive, not liquid)
  float warpTime = u_time * 0.008;

  // Live-edge plank: warp is predominantly horizontal, with gentle vertical drift
  // Use anisotropic warp — stretch x more than y for plank-like grain direction
  vec2 pWarp = vec2(p.x * 0.6, p.y * 2.2); // squash vertically to make rings run horizontally

  // Single-pass domain warp — keep it subtle to avoid marble look
  vec2 warp1 = vec2(
    fbm(pWarp * 1.2 + vec2(0.0, warpTime)),
    fbm(pWarp * 1.2 + vec2(4.3, warpTime + 0.7))
  );

  // Warped coordinate for ring generation — mostly horizontal flow
  vec2 q = p + vec2(warp1.x * 0.5, warp1.y * 1.2);

  // Ring coordinate: primarily horizontal with slight diagonal for plank feel
  float ringCoord = q.y * 3.5 + q.x * 0.15;

  // One focal knot off to the right — classic live-edge feature
  vec2 knotCenter = vec2(aspect * 0.72, 0.48);
  float knotDist = length(q - knotCenter) * 2.8;
  ringCoord += 0.6 * exp(-knotDist * knotDist * 0.8);

  // Sharp ring banding: raise sin to a power for crisp lines
  float ring = sin(ringCoord * 11.0);
  ring = sign(ring) * pow(abs(ring), 0.40); // sharpen
  float t = ring * 0.5 + 0.5;

  // Fine high-frequency grain streaks along x axis
  float streak = noise(vec2(p.x * 28.0, p.y * 3.5 + warpTime * 0.3)) * 0.08;
  t = clamp(t + streak, 0.0, 1.0);

  vec3 col = woodRamp(t);

  // Quarter-sawn ray fleck: bright brass scatter
  float fleck = noise(p * 55.0 + vec2(warpTime * 0.5, 0.0));
  float fleckMask = smoothstep(0.82, 0.95, fleck);
  // Only show flecks where grain is mid-tone (not in deep shadows)
  fleckMask *= smoothstep(0.25, 0.55, t);
  col = mix(col, vec3(0.75, 0.60, 0.38), fleckMask * 0.55);

  // Animated specular sheen band — rakes across grain every ~12s
  float sheenCycle = mod(u_time * 0.083, 1.0); // 0→1 every 12s
  float sheenX = sheenCycle * (aspect + 0.4) - 0.2; // left→right sweep
  float sheenDist = abs(p.x - sheenX);
  float sheen = smoothstep(0.18, 0.0, sheenDist) * 0.22;
  // Sheen is stronger on brass ring crests
  sheen *= smoothstep(0.45, 0.75, t);
  col += sheen * vec3(0.85, 0.72, 0.50);

  // Left-third darker scrim for headline legibility
  float scrim = smoothstep(0.55, 0.0, uv.x);
  col = mix(col, vec3(0.10, 0.075, 0.055), scrim * 0.62);

  // Subtle vignette
  float vig = uv.x * (1.0 - uv.x) * uv.y * (1.0 - uv.y) * 16.0;
  col *= 0.82 + 0.18 * vig;

  fragColor = vec4(col, 1.0);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error("[WoodGrain] shader error:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function WoodGrainCanvas({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Respect prefers-reduced-motion
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) return; // graceful fallback — CSS background-color shows

    // Compile program
    const vert = compileShader(gl, gl.VERTEX_SHADER, VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vert || !frag) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vert);
    gl.attachShader(prog, frag);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("[WoodGrain] link error:", gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);

    // Full-screen quad
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, "u_time");
    const uRes  = gl.getUniformLocation(prog, "u_res");

    let raf = 0;
    let last = 0;
    const TARGET_FPS = 30;
    const FRAME_MS = 1000 / TARGET_FPS;

    function resize() {
      // Half-res framebuffer for performance
      const dpr = Math.min(window.devicePixelRatio, 2);
      const w = Math.floor(canvas!.clientWidth  * dpr * 0.5);
      const h = Math.floor(canvas!.clientHeight * dpr * 0.5);
      if (canvas!.width !== w || canvas!.height !== h) {
        canvas!.width  = w;
        canvas!.height = h;
        gl!.viewport(0, 0, w, h);
      }
    }

    function render(now: number) {
      raf = requestAnimationFrame(render);
      if (now - last < FRAME_MS) return;
      last = now;
      resize();
      gl!.useProgram(prog);
      gl!.uniform1f(uTime, prefersReduced ? 0.0 : now * 0.001);
      gl!.uniform2f(uRes, canvas!.width, canvas!.height);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }

    raf = requestAnimationFrame(render);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      gl.deleteProgram(prog);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteBuffer(buf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ display: "block", width: "100%", height: "100%", imageRendering: "auto" }}
      aria-hidden="true"
    />
  );
}
