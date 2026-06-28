import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useQuoteCart } from "@/hooks/useQuoteCart";

function NavGrainStrip({ visible }: { visible: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) return;

    const VERT = `#version 300 es\nin vec2 a_pos;\nvoid main(){gl_Position=vec4(a_pos,0.,1.);}\n`;
    const FRAG = `#version 300 es\nprecision mediump float;\nuniform float u_t;\nuniform vec2 u_res;\nout vec4 o;\nfloat h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}\nfloat fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n(p);p*=2.1;a*=.5;}return v;}\nvoid main(){\nvec2 uv=gl_FragCoord.xy/u_res;\nfloat grain_x=uv.x*u_res.x*.12;\nfloat warp=fbm(vec2(grain_x*.08,u_t*.03))*2.4;\nfloat ring=sin((grain_x+warp)*0.55+u_t*.04)*0.5+0.5;\nring=pow(ring,1.8);\nvec3 espresso=vec3(.169,.129,.102);\nvec3 walnut=vec3(.353,.275,.212);\nvec3 brass=vec3(.659,.522,.306);\nvec3 col=mix(espresso,mix(walnut,brass,ring*ring),ring);\nfloat streak=pow(fbm(vec2(grain_x*.25,u_t*.02+uv.y*8.)),3.)*0.4;\ncol+=brass*streak;\no=vec4(col,1.);\n}`;

    const compileShader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vert = compileShader(gl.VERTEX_SHADER, VERT);
    const frag = compileShader(gl.FRAGMENT_SHADER, FRAG);
    if (!vert || !frag) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vert); gl.attachShader(prog, frag); gl.linkProgram(prog);
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "a_pos");
    const uT = gl.getUniformLocation(prog, "u_t");
    const uRes = gl.getUniformLocation(prog, "u_res");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);

    let raf = 0;
    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (prefersReduced) return;
      gl.useProgram(prog);
      gl.uniform1f(uT, now * 0.001);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(raf); gl.deleteProgram(prog); gl.deleteBuffer(buf); };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: "3px",
        width: "100%",
        opacity: visible ? 1 : 0,
        transition: "opacity 0.6s ease",
        pointerEvents: "none",
      }}
    />
  );
}

export default function Navbar() {
  const [location] = useLocation();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { count } = useQuoteCart();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { label: "Living", href: "/catalog?category=living" },
    { label: "Dining", href: "/catalog?category=dining" },
    { label: "Bedroom", href: "/catalog?category=bedroom" },
    { label: "Bath", href: "/catalog?category=bath" },
    { label: "Home Office", href: "/catalog?category=home-office" },
    { label: "Outdoor", href: "/catalog?category=outdoor" },
  ];

  // On catalog pages, animate Sakred to center on scroll and fade nav items
  const isCatalog = location.startsWith("/catalog") && !location.startsWith("/catalog/");
  const catalogScrolled = isCatalog && scrolled;

  return (
    <nav className="sticky top-0 z-50 bg-background/98 backdrop-blur-sm border-b border-border/60" style={{ position: "relative" }}>
      {/*
        Layout strategy for catalog scroll animation:
        - The inner container is position:relative with a fixed height.
        - The wordmark is ALWAYS position:absolute so CSS can transition left/transform.
        - When not scrolled: left=0, transform=translateY(-50%) → sits at the left edge (normal navbar position).
        - When scrolled on catalog: left=50%, transform=translate(-50%,-50%) → centered.
        - Nav links and right actions fade out via opacity transition.
        - A transparent placeholder <div> on the left keeps the flex layout from collapsing.
      */}
      <div className="container h-14 md:h-16" style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between" }}>

        {/* Invisible placeholder to hold left-side flex space */}
        <div style={{ visibility: "hidden", fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: "clamp(14px, 2.5vw, 17px)", letterSpacing: "0.28em", whiteSpace: "nowrap" }} aria-hidden="true">
          Sakred
        </div>

        {/* Wordmark — always absolute, transitions left+transform for smooth slide to center */}
        <Link
          href="/"
          style={{
            position: "absolute",
            top: "50%",
            left: catalogScrolled ? "50%" : "0",
            transform: catalogScrolled ? "translate(-50%, -50%)" : "translateY(-50%)",
            transition: "left 0.75s cubic-bezier(0.16,1,0.3,1), transform 0.75s cubic-bezier(0.16,1,0.3,1)",
            zIndex: 2,
            whiteSpace: "nowrap",
            textDecoration: "none",
          }}
        >
          <span
            className="cursor-pointer select-none uppercase"
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontWeight: 500,
              fontSize: "clamp(14px, 2.5vw, 17px)",
              letterSpacing: "0.28em",
              color: "var(--foreground)",
              display: "block",
            }}
          >
            Sakred
          </span>
        </Link>

        {/* Desktop category nav — fades out on catalog scroll */}
        <div
          className="hidden lg:flex items-center gap-7"
          style={{
            opacity: catalogScrolled ? 0 : 1,
            pointerEvents: catalogScrolled ? "none" : "auto",
            transition: "opacity 0.5s ease",
          }}
        >
          {navLinks.map((link) => {
            const active = location.startsWith("/catalog") && location.includes(link.href.split("=")[1]);
            return (
              <Link key={link.href} href={link.href}>
                <span
                  className="cursor-pointer transition-colors"
                  style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: "11px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    fontWeight: 400,
                    color: active ? "var(--foreground)" : "var(--muted-foreground)",
                    borderBottom: active ? "1px solid var(--foreground)" : "1px solid transparent",
                    paddingBottom: "2px",
                  }}
                >
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Right actions — fades out on catalog scroll */}
        <div
          className="flex items-center gap-4 md:gap-5"
          style={{
            opacity: catalogScrolled ? 0 : 1,
            pointerEvents: catalogScrolled ? "none" : "auto",
            transition: "opacity 0.5s ease",
          }}
        >
          {/* Quote cart — "CART N" style */}
          <Link href="/quote-cart">
            <span
              className="flex items-center gap-2 cursor-pointer hover:opacity-60 transition-opacity"
              style={{ fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 400 }}
            >
              Cart
              <span
                className="inline-flex items-center justify-center rounded-full text-[10px] font-medium"
                style={{
                  width: "19px",
                  height: "19px",
                  background: count > 0 ? "var(--foreground)" : "var(--muted)",
                  color: count > 0 ? "var(--background)" : "var(--muted-foreground)",
                  fontFamily: "'Jost', sans-serif",
                  transition: "background 0.2s",
                }}
              >
                {count > 9 ? "9+" : count}
              </span>
            </span>
          </Link>

          {/* Admin link (desktop) */}
          {user?.role === "admin" && (
            <Link href="/admin/quotes">
              <span
                className="hidden md:block cursor-pointer hover:opacity-60 transition-opacity"
                style={{ fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--accent)" }}
              >
                Admin
              </span>
            </Link>
          )}

          {/* Mobile hamburger */}
          <button
            className="lg:hidden p-1.5 hover:opacity-60 transition-opacity"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border/60 bg-background">
          <div className="container py-2">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <span
                  className="flex items-center py-4 border-b border-border/40 last:border-0 cursor-pointer hover:opacity-60 transition-opacity"
                  style={{ fontFamily: "'Jost', sans-serif", fontSize: "12px", letterSpacing: "0.20em", textTransform: "uppercase", color: "var(--muted-foreground)" }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </span>
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link href="/admin/quotes">
                <span
                  className="flex items-center py-4 cursor-pointer hover:opacity-60 transition-opacity"
                  style={{ fontFamily: "'Jost', sans-serif", fontSize: "12px", letterSpacing: "0.20em", textTransform: "uppercase", color: "var(--accent)" }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Admin
                </span>
              </Link>
            )}
          </div>
        </div>
      )}
      <NavGrainStrip visible={scrolled} />
    </nav>
  );
}
