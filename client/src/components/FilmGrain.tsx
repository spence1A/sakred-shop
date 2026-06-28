import { useEffect, useRef } from "react";

/**
 * FilmGrain — a very subtle animated noise overlay that makes the whole site
 * feel like it's printed on living, textured paper.
 *
 * Technique: WebGL2 fragment shader that generates per-frame pseudo-random
 * noise, blended at low opacity in "screen" mode so it only brightens slightly.
 * Runs at ~20fps to feel like film grain rather than video noise.
 * Respects prefers-reduced-motion (freezes grain).
 * Half-resolution framebuffer for performance.
 */

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG = `#version 300 es
precision mediump float;
uniform float u_time;
uniform vec2  u_res;
out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  // Quantise time to ~20fps so grain "ticks" like film
  float t = floor(u_time * 20.0) / 20.0;
  float n = hash(uv + t * 0.37 + vec2(t * 0.13, t * 0.29));
  // Very faint — only the top 15% of noise values show
  float grain = smoothstep(0.85, 1.0, n) * 0.18;
  fragColor = vec4(vec3(grain), grain * 0.5);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function FilmGrain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return; // leave canvas transparent

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: false });
    if (!gl) return;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vert || !frag) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vert);
    gl.attachShader(prog, frag);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "a_pos");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uRes = gl.getUniformLocation(prog, "u_res");

    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let raf = 0;
    let lastFrame = 0;
    const FPS = 20;
    const INTERVAL = 1000 / FPS;

    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = Math.round(canvas.offsetWidth * dpr * 0.5);
      canvas.height = Math.round(canvas.offsetHeight * dpr * 0.5);
      gl.viewport(0, 0, canvas.width, canvas.height);
    });
    ro.observe(canvas);

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (now - lastFrame < INTERVAL) return;
      lastFrame = now;
      gl.useProgram(prog);
      gl.uniform1f(uTime, now * 0.001);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 9999,
        mixBlendMode: "screen",
        opacity: 0.35,
      }}
    />
  );
}
