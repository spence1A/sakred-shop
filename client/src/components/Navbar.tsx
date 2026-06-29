import { Link, useLocation, useSearch, useRouter } from "wouter";
import { Menu, X, Search } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useQuoteCart } from "@/hooks/useQuoteCart";
import { trpc } from "@/lib/trpc";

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

// Exported so Catalog.tsx can read the current header height for top-padding
export const CATALOG_HEADER_COLLAPSED_H = 44; // px — single-row height
export const CATALOG_HEADER_EXPANDED_H = 88;  // px — two-row height (approx)

export default function Navbar() {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { count } = useQuoteCart();
  const [scrolled, setScrolled] = useState(false);
  // Latch: once the user has scrolled past threshold on catalog, keep tabs visible
  const [tabsUnlocked, setTabsUnlocked] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: categories } = trpc.categories.list.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
  });
  const topLevelCats = (categories?.filter((c: any) => !c.parentId) || []) as Array<{ id: number; name: string; slug: string }>;

  useEffect(() => {
    const onScroll = () => {
      const isScrolled = window.scrollY > 60;
      setScrolled(isScrolled);
      if (isScrolled) setTabsUnlocked(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Debounce timer ref for URL updates
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync local search input with URL ?q= param (only when URL changes externally)
  useEffect(() => {
    const params = new URLSearchParams(search);
    const urlQ = params.get("q") || "";
    // Only sync from URL if the input isn't focused (avoid clobbering while typing)
    if (document.activeElement !== searchInputRef.current) {
      setSearchQuery(urlQ);
    }
    if (urlQ) setSearchOpen(true);
  }, [search]);

  // Reset latch when navigating away from catalog
  useEffect(() => {
    if (!location.startsWith("/catalog")) {
      setSearchOpen(false);
      setSearchQuery("");
      setTabsUnlocked(false);
    }
  }, [location]);

  const navLinks = [
    { label: "Living",      href: "/catalog?category=living",      slug: "living" },
    { label: "Dining",      href: "/catalog?category=dining",      slug: "dining" },
    { label: "Bedroom",     href: "/catalog?category=bedroom",     slug: "bedroom" },
    { label: "Bath",        href: "/catalog?category=bath",        slug: "bath" },
    { label: "Home Office", href: "/catalog?category=home-office", slug: "home-office" },
    { label: "Outdoor",     href: "/catalog?category=outdoor",     slug: "outdoor" },
  ];

  const isCatalog = location.startsWith("/catalog") && !location.startsWith("/catalog/");
  const catalogScrolled = isCatalog && scrolled; // true = user scrolled = logo small
  const showTabs = isCatalog && tabsUnlocked;    // true once scrolled, stays true via latch

  const params = new URLSearchParams(search);
  const categorySlug = params.get("category") || "";

  const navPosition: React.CSSProperties["position"] = isCatalog ? "fixed" : "sticky";

  // Font size for the wordmark
  const logoFontSize = (isCatalog && !catalogScrolled)
    ? "clamp(36px, 7vw, 60px)"
    : "clamp(14px, 2.5vw, 17px)";

  // Row height tracks the logo size
  const row1Height = (isCatalog && !catalogScrolled)
    ? "clamp(72px, 12vw, 100px)"
    : `${CATALOG_HEADER_COLLAPSED_H}px`;

  return (
    <>
      <nav
        style={{
          position: navPosition,
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          background: "rgba(var(--background-rgb, 240 232 223) / 0.98)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        {/* ── ROW 1 ── */}
        <div
          style={{
            height: row1Height,
            transition: "height 1s cubic-bezier(0.16,1,0.3,1)",
            display: "flex",
            alignItems: "center",
            position: "relative",
            padding: "0 24px",
          }}
        >
          {/* LEFT spacer — only on catalog so Cart/Admin stays right */}
          {isCatalog && <div style={{ flex: 1 }} />}

          {/* Wordmark */}
          <Link
            href="/"
            style={isCatalog ? {
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 3,
              whiteSpace: "nowrap",
              textDecoration: "none",
            } : {
              position: "relative",
              zIndex: 3,
              whiteSpace: "nowrap",
              textDecoration: "none",
              flexShrink: 0,
              marginRight: "auto",
            }}
          >
            <span
              className="cursor-pointer select-none uppercase"
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontWeight: (isCatalog && !catalogScrolled) ? 600 : 500,
                fontSize: logoFontSize,
                letterSpacing: "0.28em",
                color: "var(--foreground)",
                display: "block",
                transition: "font-size 1s cubic-bezier(0.16,1,0.3,1), font-weight 1s ease",
              }}
            >
              Sakred
            </span>
          </Link>

          {/* CENTER: nav links — non-catalog desktop only */}
          {!isCatalog && (
            <div
              className="hidden lg:flex items-center gap-7"
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                transform: "translate(-50%, -50%)",
              }}
            >
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  <span
                    className="cursor-pointer transition-colors"
                    style={{
                      fontFamily: "'Jost', sans-serif",
                      fontSize: "11px",
                      letterSpacing: "0.18em",
                      textTransform: "uppercase",
                      fontWeight: 400,
                      color: "var(--muted-foreground)",
                      paddingBottom: "2px",
                    }}
                  >
                    {link.label}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* Mobile search icon — catalog only, always visible so users can search without scrolling */}
          {isCatalog && (
            <button
              className="lg:hidden flex items-center justify-center"
              onClick={() => {
                setSearchOpen(true);
                setTabsUnlocked(true);
                setTimeout(() => searchInputRef.current?.focus(), 80);
              }}
              aria-label="Open search"
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--foreground)",
                padding: "4px 8px",
                flexShrink: 0,
              }}
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {/* RIGHT: Cart + Admin — always on the right */}
          <div
            className="flex items-center gap-4 md:gap-5"
            style={{
              flexShrink: 0,
              marginLeft: isCatalog ? 0 : "auto",
              // On catalog: fade in once scrolled (mobile: always show after scroll)
              opacity: isCatalog && !catalogScrolled ? 0 : 1,
              pointerEvents: isCatalog && !catalogScrolled ? "none" : "auto",
              transition: "opacity 0.6s ease",
            }}
          >
            {user?.role === "admin" && (
              <Link href="/admin/quotes">
                <span
                  className="hidden md:block cursor-pointer hover:opacity-60 transition-opacity"
                  style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: "11px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "var(--accent)",
                  }}
                >
                  Admin
                </span>
              </Link>
            )}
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
            {/* Hamburger — only on non-catalog mobile */}
            {!isCatalog && (
              <button
                className="lg:hidden p-1.5 hover:opacity-60 transition-opacity"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>

        {/* ── ROW 2: collection tabs + search — appears on first scroll, stays via latch ── */}
        <div
          style={{
            overflow: "hidden",
            maxHeight: showTabs ? "48px" : "0",
            opacity: showTabs ? 1 : 0,
            transition: "max-height 0.7s cubic-bezier(0.16,1,0.3,1), opacity 0.5s ease",
            borderTop: showTabs ? "1px solid var(--border)" : "none",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "48px",
              gap: 0,
              overflowX: "auto",
              WebkitOverflowScrolling: "touch" as any,
              scrollbarWidth: "none" as any,
              padding: "0 16px",
            }}
          >
            {/* All tab */}
            <Link href="/catalog">
              <span
                style={{
                  display: "inline-block",
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  padding: "0 14px",
                  color: !categorySlug ? "var(--foreground)" : "var(--muted-foreground)",
                  fontWeight: !categorySlug ? 500 : 400,
                  borderBottom: !categorySlug ? "2px solid var(--foreground)" : "2px solid transparent",
                  paddingBottom: "2px",
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                }}
              >
                All
              </span>
            </Link>

            {topLevelCats.map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <span
                  style={{
                    display: "inline-block",
                    fontFamily: "'Jost', sans-serif",
                    fontSize: "11px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    padding: "0 14px",
                    color: categorySlug === cat.slug ? "var(--foreground)" : "var(--muted-foreground)",
                    fontWeight: categorySlug === cat.slug ? 500 : 400,
                    borderBottom: categorySlug === cat.slug ? "2px solid var(--foreground)" : "2px solid transparent",
                    paddingBottom: "2px",
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  {cat.name}
                </span>
              </Link>
            ))}

            {/* Search toggle */}
            {!searchOpen ? (
              <button
                onClick={() => { setSearchOpen(true); setTimeout(() => searchInputRef.current?.focus(), 50); }}
                className="hover:opacity-60 transition-opacity"
                aria-label="Open search"
                style={{ background: "none", border: "none", cursor: "pointer", padding: "0 8px", color: "var(--muted-foreground)", display: "flex", alignItems: "center" }}
              >
                <Search className="w-4 h-4" />
              </button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "0 8px" }}>
                <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    // Update local state immediately so input feels responsive
                    setSearchQuery(val);
                    // Debounce URL update to avoid navigation on every keystroke
                    // (which resets scroll position and dismisses mobile keyboard)
                    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
                    searchDebounceRef.current = setTimeout(() => {
                      const params = new URLSearchParams(search);
                      if (val) {
                        params.set("q", val);
                      } else {
                        params.delete("q");
                      }
                      setLocation(`/catalog?${params.toString()}`);
                    }, 350);
                  }}
                  style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: "12px",
                    letterSpacing: "0.08em",
                    width: "160px",
                    border: "none",
                    borderBottom: "1px solid var(--border)",
                    background: "transparent",
                    outline: "none",
                    padding: "2px 0",
                    color: "var(--foreground)",
                  }}
                />
                <button
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                    // Clear ?q= from URL
                    const params = new URLSearchParams(search);
                    params.delete("q");
                    const qs = params.toString();
                    setLocation(qs ? `/catalog?${qs}` : "/catalog");
                  }}
                  className="hover:opacity-60 transition-opacity"
                  aria-label="Close search"
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted-foreground)", padding: 0, display: "flex", alignItems: "center" }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile slide-down menu — non-catalog only */}
        {!isCatalog && mobileMenuOpen && (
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

      {/* Spacer so fixed navbar doesn't overlap content on catalog pages */}
      {isCatalog && (
        <div
          aria-hidden="true"
          style={{
            // Row 1 height + tabs row height (48px) when tabs are unlocked
            height: showTabs ? `calc(${row1Height} + 49px)` : row1Height,
            transition: "height 1s cubic-bezier(0.16,1,0.3,1)",
          }}
        />
      )}
    </>
  );
}
