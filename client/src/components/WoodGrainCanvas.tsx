import { useEffect, useRef } from "react";

/**
 * WoodGrainCanvas — thin, sharp, fast-moving grain lines
 *
 * Palette: near-transparent cream background with dark ashy charcoal lines.
 * The cream zones are very light (high transparency) so the page bg shows through.
 * Lines are thin, sharp-edged, and move at a lively pace.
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
    mix(hash(i),             hash(i + vec2(1,0)), u.x),
    mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x),
    u.y
  ) * 2.0 - 1.0;
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p  = p * 2.1 + vec2(3.7, 1.3);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  // Lively movement — fast enough to feel alive, not dizzying
  float t = u_time * 0.018;

  // Domain warp — two layers for organic flow
  vec2 pWarp = vec2(p.x * 0.6, p.y * 2.2);
  vec2 warp1 = vec2(
    fbm(pWarp * 1.3 + vec2(0.0, t)),
    fbm(pWarp * 1.3 + vec2(5.2, t + 1.1))
  );
  vec2 q = p + warp1 * vec2(0.45, 1.1);

  // Second warp pass for extra complexity
  vec2 warp2 = vec2(
    fbm(q * 1.8 + vec2(t * 0.7, 2.3)),
    fbm(q * 1.8 + vec2(t * 0.7 + 3.1, 0.9))
  );
  vec2 r = q + warp2 * 0.3;

  // Grain coordinate — tightly packed horizontal lines
  float ringCoord = r.y * 18.0 + r.x * 0.25;

  // One knot
  vec2 knotCenter = vec2(aspect * 0.62, 0.48);
  float knotDist = length(r - knotCenter) * 3.0;
  ringCoord += 0.7 * exp(-knotDist * knotDist * 1.2);

  // Sharp thin lines: use a narrow band of the sine wave
  // sin oscillates -1..1; we want thin dark lines at the zero-crossings
  float s = sin(ringCoord * 6.283185);

  // Sharpen: raise to a high power to get thin spikes
  // smoothstep creates a crisp edge rather than a soft gradient
  float lineWidth = 0.18; // 0=infinitely thin, 1=fills everything
  float line = 1.0 - smoothstep(0.0, lineWidth, abs(s));

  // Fine micro-grain noise on the lines themselves
  float micro = noise(vec2(p.x * 60.0, p.y * 8.0 + t * 0.4)) * 0.15;
  line = clamp(line + micro * line, 0.0, 1.0);

  // INVERTED: cream is the dominant background, dark lines are the grain
  // The canvas is mostly opaque cream; only the thin lines are dark charcoal.
  vec3 creamColor = vec3(0.941, 0.910, 0.875); // #F0E8DF cream linen
  vec3 lineColor  = vec3(0.17, 0.16, 0.15);    // dark ashy charcoal

  // Blend: line=1 -> dark charcoal, line=0 -> cream
  vec3 col = mix(creamColor, lineColor, line);

  // Alpha: cream zones are fully opaque, lines are also opaque (solid canvas)
  // We want the whole canvas visible so the cream bg shows
  float alpha = 0.92;

  // Vignette — very subtle edge darkening
  float vig = uv.x * (1.0 - uv.x) * uv.y * (1.0 - uv.y) * 10.0;
  alpha *= 0.88 + 0.12 * vig;

  fragColor = vec4(col, clamp(alpha, 0.0, 1.0));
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

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Use alpha:true so transparent areas show the page background through
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: false });
    if (!gl) return;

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

    // Enable blending so transparent areas composite over the page bg
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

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
    const TARGET_FPS = 40;
    const FRAME_MS = 1000 / TARGET_FPS;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio, 2);
      // Half-res for performance — still looks sharp for grain lines
      const w = Math.floor(canvas!.clientWidth  * dpr * 0.6);
      const h = Math.floor(canvas!.clientHeight * dpr * 0.6);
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
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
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
