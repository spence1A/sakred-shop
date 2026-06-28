import { useEffect, useRef } from "react";

interface WoodGrainCanvasProps {
  contrast?: number;  // u_amp, default 3.0
  grain?: boolean;    // film grain on/off, default true
  speed?: number;     // multiplier on elapsed time, default 1
  className?: string;
}

const FALLBACK_BG = "#F1E9E0";

const VERT_SRC = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG_SRC = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2  u_resolution;
uniform float u_time;
uniform float u_amp;
uniform float u_grain;
const vec3 CREAM    = vec3(0.945, 0.914, 0.878);
const vec3 LINEN_HI = vec3(0.980, 0.957, 0.925);
const vec3 TAUPE    = vec3(0.847, 0.796, 0.737);
const float SPEED   = 0.48;
float hash21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
  float a = hash21(i), b = hash21(i+vec2(1.,0.)), c = hash21(i+vec2(0.,1.)), d = hash21(i+vec2(1.,1.));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float fbm(vec2 p){ float v=0., a=0.5; for(int i=0;i<5;i++){ v += a*vnoise(p); p *= 2.02; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float ar = u_resolution.x / u_resolution.y;
  float t = u_time * SPEED;
  vec2 sc = vec2(2.0*ar, 2.0);
  vec2 q  = vec2(fbm(uv*sc + vec2(0.0, t)), fbm(uv*sc + vec2(5.2, -t)));
  float f = fbm(uv*sc + q*1.8 + vec2(t*0.15, 0.0));
  vec3 col = CREAM;
  col = mix(col, TAUPE,    smoothstep(0.34, 0.78, f) * 0.55 * u_amp);
  col = mix(col, LINEN_HI, smoothstep(0.52, 0.96, f) * 0.45 * u_amp);
  float d = distance(uv, vec2(0.5));
  float vig = smoothstep(1.05, 0.4, d);
  col = mix(col * 0.955, col, vig);
  float g = (hash21(floor(gl_FragCoord.xy) + floor(u_time * 7.0)) - 0.5) * 0.03 * u_grain;
  col += g;
  fragColor = vec4(col, 1.0);
}
`;

export default function WoodGrainCanvas({
  contrast = 3.0,
  grain = true,
  speed = 1,
  className = "",
}: WoodGrainCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) {
      canvas.style.background = FALLBACK_BG;
      return;
    }

    const compileShader = (type: number, src: string): WebGLShader | null => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error("[WoodGrainCanvas] shader compile error:", gl.getShaderInfoLog(s));
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vert = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const frag = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vert || !frag) {
      canvas.style.background = FALLBACK_BG;
      return;
    }

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vert);
    gl.attachShader(prog, frag);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("[WoodGrainCanvas] program link error:", gl.getProgramInfoLog(prog));
      canvas.style.background = FALLBACK_BG;
      return;
    }

    // Single fullscreen triangle
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aP = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);

    const uRes   = gl.getUniformLocation(prog, "u_resolution");
    const uTime  = gl.getUniformLocation(prog, "u_time");
    const uAmp   = gl.getUniformLocation(prog, "u_amp");
    const uGrainU = gl.getUniformLocation(prog, "u_grain");

    // DPR-aware resize via ResizeObserver
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const setSize = () => {
      const w = Math.round(canvas.clientWidth  * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width  = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    setSize();
    const ro = new ResizeObserver(setSize);
    ro.observe(canvas);

    // Visibility / intersection tracking — pause when hidden/offscreen
    let visible = true;
    let docVisible = document.visibilityState === "visible";
    const onVisChange = () => { docVisible = document.visibilityState === "visible"; };
    document.addEventListener("visibilitychange", onVisChange);
    const io = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; });
    io.observe(canvas);

    // Elapsed time accumulator (so pausing doesn't cause a jump)
    let elapsedSecs = 0;
    let lastTs: number | null = null;
    let rafId = 0;

    const drawFrame = (t: number) => {
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uAmp, contrast);
      gl.uniform1f(uGrainU, grain ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    if (prefersReduced) {
      drawFrame(0);
    } else {
      const loop = (now: number) => {
        rafId = requestAnimationFrame(loop);
        if (!visible || !docVisible) {
          lastTs = null;
          return;
        }
        if (lastTs !== null) {
          elapsedSecs += ((now - lastTs) / 1000) * speed;
        }
        lastTs = now;
        drawFrame(elapsedSecs);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
      gl.deleteBuffer(buf);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteProgram(prog);
      (gl.getExtension("WEBGL_lose_context") as any)?.loseContext();
    };
  }, [contrast, grain, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        pointerEvents: "none",
        background: FALLBACK_BG,
      }}
    />
  );
}
