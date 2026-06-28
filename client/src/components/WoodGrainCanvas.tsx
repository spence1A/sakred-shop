import { useEffect, useRef } from "react";

/**
 * WoodGrainCanvas — cream linen + ashy charcoal grain shader
 *
 * Palette: cream #F0E8DF ↔ ashy charcoal #2C2C2C
 * Slower movement (~0.003 warp speed) for an organic, breathing feel.
 * Exports a luminance texture via onLuminance callback so the hero
 * can adaptively switch text between white and dark.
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
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p  = p * 2.1 + vec2(3.7, 1.3);
    a *= 0.5;
  }
  return v;
}

// Cream linen to ashy charcoal ramp
// t=0 → deep charcoal, t=0.5 → mid ash, t=1 → warm cream linen
vec3 grainRamp(float t) {
  vec3 charcoal = vec3(0.172, 0.172, 0.172); // #2C2C2C ashy black
  vec3 ash      = vec3(0.48,  0.46,  0.44);  // mid warm grey
  vec3 cream    = vec3(0.941, 0.910, 0.875); // #F0E8DF cream linen
  if (t < 0.5) return mix(charcoal, ash, t * 2.0);
  return mix(ash, cream, (t - 0.5) * 2.0);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  // Very slow warp — organic breathing, not liquid
  float warpTime = u_time * 0.003;

  vec2 pWarp = vec2(p.x * 0.55, p.y * 2.0);

  vec2 warp1 = vec2(
    fbm(pWarp * 1.1 + vec2(0.0, warpTime)),
    fbm(pWarp * 1.1 + vec2(4.3, warpTime + 0.7))
  );

  vec2 q = p + vec2(warp1.x * 0.55, warp1.y * 1.3);

  // Horizontal grain bands
  float ringCoord = q.y * 3.2 + q.x * 0.12;

  // One knot off-center
  vec2 knotCenter = vec2(aspect * 0.68, 0.52);
  float knotDist = length(q - knotCenter) * 2.6;
  ringCoord += 0.55 * exp(-knotDist * knotDist * 0.9);

  float ring = sin(ringCoord * 10.0);
  ring = sign(ring) * pow(abs(ring), 0.45);
  float t = ring * 0.5 + 0.5;

  // Fine grain streaks
  float streak = noise(vec2(p.x * 26.0, p.y * 3.2 + warpTime * 0.25)) * 0.07;
  t = clamp(t + streak, 0.0, 1.0);

  vec3 col = grainRamp(t);

  // Subtle specular sheen — slow sweep every ~18s
  float sheenCycle = mod(u_time * 0.056, 1.0);
  float sheenX = sheenCycle * (aspect + 0.4) - 0.2;
  float sheenDist = abs(p.x - sheenX);
  float sheen = smoothstep(0.16, 0.0, sheenDist) * 0.12;
  sheen *= smoothstep(0.55, 0.85, t); // only on cream zones
  col += sheen * vec3(1.0, 0.97, 0.93);

  // Vignette
  float vig = uv.x * (1.0 - uv.x) * uv.y * (1.0 - uv.y) * 14.0;
  col *= 0.84 + 0.16 * vig;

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

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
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
