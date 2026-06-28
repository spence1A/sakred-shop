import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const HERO_IMAGE = "https://manus.space/manus-storage/sakred-hero_9bb7b584.jpg";

const CATEGORY_SLUGS: Record<string, string> = {
  living: "Living",
  dining: "Dining",
  bedroom: "Bedroom",
  bath: "Bath",
  "home-office": "Home Office",
  outdoor: "Outdoor",
};

export default function Home() {
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: featuredProducts } = trpc.products.list.useQuery({ limit: 6 });

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <Navbar />

      {/* ── HERO ─────────────────────────────────────── */}
      <section
        className="relative overflow-hidden"
        style={{
          minHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "var(--background)",
        }}
      >
        {/* Subtle diagonal linen texture — SVG pattern overlay */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
          style={{ opacity: 0.18 }}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="linen" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="60" stroke="#8B7355" strokeWidth="0.5" />
              <line x1="20" y1="0" x2="20" y2="60" stroke="#8B7355" strokeWidth="0.3" />
              <line x1="40" y1="0" x2="40" y2="60" stroke="#8B7355" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#linen)" />
        </svg>

        {/* Giant "Sakred" watermark — same cream tone, barely visible */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <span
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontWeight: 300,
              fontSize: "clamp(160px, 28vw, 400px)",
              lineHeight: 1,
              color: "var(--foreground)",
              opacity: 0.055,
              letterSpacing: "0.02em",
              userSelect: "none",
              whiteSpace: "nowrap",
            }}
          >
            Sakred
          </span>
        </div>

        {/* Hero content */}
        <div className="relative container sk-rise" style={{ paddingTop: "100px", paddingBottom: "100px" }}>
          <div
            className="sk-rise sk-rise-delay-1"
            style={{
              fontFamily: "'Jost', sans-serif",
              fontSize: "11px",
              letterSpacing: "0.34em",
              textTransform: "uppercase",
              color: "var(--accent)",
              marginBottom: "24px",
            }}
          >
            Modern Heirlooms — Est. MMXXVI
          </div>

          <h1
            className="sk-rise sk-rise-delay-2"
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontWeight: 300,
              fontSize: "clamp(2.8rem, 7vw, 5.5rem)",
              lineHeight: 1.06,
              color: "var(--foreground)",
              maxWidth: "14ch",
              margin: "0 0 28px 0",
            }}
          >
            The quiet luxury of a considered home
          </h1>

          <p
            className="sk-rise sk-rise-delay-3"
            style={{
              fontFamily: "'Jost', sans-serif",
              fontSize: "15px",
              lineHeight: 1.85,
              color: "var(--muted-foreground)",
              maxWidth: "46ch",
              marginBottom: "44px",
            }}
          >
            Furniture and objects made slowly, in small numbers, from honest materials. Pieces meant to be lived with for a lifetime.
          </p>

          <div className="flex flex-wrap gap-3 sk-rise sk-rise-delay-4">
            <Link href="/catalog">
              <span
                className="cursor-pointer hover:opacity-75 transition-opacity"
                style={{
                  display: "inline-block",
                  padding: "14px 34px",
                  background: "var(--foreground)",
                  color: "var(--background)",
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.20em",
                  textTransform: "uppercase",
                  fontWeight: 400,
                }}
              >
                Explore the Collection
              </span>
            </Link>
            <Link href="/quote-cart">
              <span
                className="cursor-pointer hover:opacity-75 transition-opacity"
                style={{
                  display: "inline-block",
                  padding: "14px 34px",
                  border: "1px solid var(--foreground)",
                  color: "var(--foreground)",
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.20em",
                  textTransform: "uppercase",
                  fontWeight: 400,
                  background: "transparent",
                }}
              >
                View Quote Cart
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── CATEGORIES ───────────────────────────────── */}
      <section style={{ padding: "80px 0 90px", borderBottom: "1px solid var(--border)" }}>
        <div className="container">
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "48px" }}>
            <div>
              <div
                style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.30em",
                  textTransform: "uppercase",
                  color: "var(--accent)",
                  marginBottom: "14px",
                }}
              >
                Shop by Room
              </div>
              <h2
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontWeight: 300,
                  fontSize: "clamp(2rem, 4vw, 3rem)",
                  margin: 0,
                  lineHeight: 1.1,
                }}
              >
                The Collection
              </h2>
            </div>
            <Link href="/catalog">
              <span
                className="cursor-pointer hover:opacity-60 transition-opacity hidden md:block"
                style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  borderBottom: "1px solid var(--foreground)",
                  paddingBottom: "3px",
                }}
              >
                View All
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px" style={{ border: "1px solid var(--border)", background: "var(--border)" }}>
            {(categories ?? Object.entries(CATEGORY_SLUGS).map(([slug, name], i) => ({ id: i, slug, name }))).map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <div
                  className="group cursor-pointer"
                  style={{
                    background: "var(--background)",
                    padding: "32px 16px",
                    textAlign: "center",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--muted)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "var(--background)")}
                >
                  <div
                    style={{
                      fontFamily: "'Cormorant Garamond', serif",
                      fontWeight: 300,
                      fontSize: "22px",
                      marginBottom: "8px",
                      lineHeight: 1,
                    }}
                  >
                    {cat.name}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Jost', sans-serif",
                      fontSize: "10px",
                      letterSpacing: "0.22em",
                      textTransform: "uppercase",
                      color: "var(--muted-foreground)",
                    }}
                  >
                    Shop
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED PRODUCTS ────────────────────────── */}
      <section style={{ padding: "80px 0 100px", borderBottom: "1px solid var(--border)" }}>
        <div className="container">
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "48px" }}>
            <div>
              <div
                style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.30em",
                  textTransform: "uppercase",
                  color: "var(--accent)",
                  marginBottom: "14px",
                }}
              >
                Newly Made
              </div>
              <h2
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontWeight: 300,
                  fontSize: "clamp(2rem, 4vw, 3rem)",
                  margin: 0,
                  lineHeight: 1.1,
                }}
              >
                This season's objects
              </h2>
            </div>
            <Link href="/catalog">
              <span
                className="cursor-pointer hover:opacity-60 transition-opacity hidden md:block"
                style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  borderBottom: "1px solid var(--foreground)",
                  paddingBottom: "3px",
                }}
              >
                View All
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredProducts?.map((product) => {
              const images = product.images ? JSON.parse(product.images) : [];
              return (
                <Link key={product.id} href={`/product/${product.slug}`}>
                  <div className="group cursor-pointer">
                    {/* Tall 3:4 image */}
                    <div
                      style={{
                        position: "relative",
                        overflow: "hidden",
                        background: "var(--muted)",
                        aspectRatio: "3 / 4",
                        marginBottom: "20px",
                      }}
                    >
                      {images[0] ? (
                        <img
                          src={images[0]}
                          alt={product.name}
                          style={{ width: "100%", height: "100%", objectFit: "contain", transition: "transform 0.7s cubic-bezier(0.22,1,0.36,1)", padding: "12px" }}
                          className="group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontFamily: "monospace",
                            fontSize: "11px",
                            letterSpacing: "0.10em",
                            color: "var(--muted-foreground)",
                          }}
                        >
                          [ image ]
                        </div>
                      )}
                    </div>

                    {/* Product info */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <h3
                        style={{
                          fontFamily: "'Cormorant Garamond', serif",
                          fontWeight: 400,
                          fontSize: "20px",
                          lineHeight: 1.2,
                          margin: 0,
                          flex: 1,
                          paddingRight: "12px",
                        }}
                        className="line-clamp-2"
                      >
                        {product.name}
                      </h3>
                      <span
                        style={{
                          fontFamily: "'Jost', sans-serif",
                          fontSize: "13px",
                          color: "var(--muted-foreground)",
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                        }}
                      >
                        {product.price || "Contact for pricing"}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── QUOTE CALLOUT ─────────────────────────────── */}
      <section
        style={{
          position: "relative",
          padding: "100px 0",
          background: "var(--foreground)",
          color: "var(--background)",
          overflow: "hidden",
          textAlign: "center",
        }}
      >
        {/* Watermark "S" */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <span
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontWeight: 300,
              fontSize: "clamp(200px, 40vw, 500px)",
              lineHeight: 1,
              color: "var(--background)",
              opacity: 0.04,
              userSelect: "none",
            }}
          >
            S
          </span>
        </div>

        <div className="relative container">
          <div
            style={{
              fontFamily: "'Jost', sans-serif",
              fontSize: "11px",
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: "var(--accent)",
              marginBottom: "28px",
            }}
          >
            Founder's Note
          </div>
          <blockquote
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontWeight: 300,
              fontStyle: "italic",
              fontSize: "clamp(1.6rem, 4vw, 2.8rem)",
              lineHeight: 1.4,
              maxWidth: "22ch",
              margin: "0 auto 36px",
              color: "var(--background)",
            }}
          >
            "A home should hold its stories as gently as it holds the light."
          </blockquote>
          <Link href="/catalog">
            <span
              className="cursor-pointer hover:opacity-70 transition-opacity"
              style={{
                display: "inline-block",
                padding: "14px 36px",
                border: "1px solid var(--background)",
                color: "var(--background)",
                fontFamily: "'Jost', sans-serif",
                fontSize: "11px",
                letterSpacing: "0.20em",
                textTransform: "uppercase",
                background: "transparent",
              }}
            >
              Explore the Collection
            </span>
          </Link>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────── */}
      <section style={{ padding: "80px 0 100px" }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: "60px" }}>
            <div
              style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: "11px",
                letterSpacing: "0.30em",
                textTransform: "uppercase",
                color: "var(--accent)",
                marginBottom: "14px",
              }}
            >
              Process
            </div>
            <h2
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontWeight: 300,
                fontSize: "clamp(2rem, 4vw, 3rem)",
                margin: 0,
              }}
            >
              How It Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-4xl mx-auto">
            {[
              { step: "01", title: "Browse", desc: "Explore our curated catalog of luxury furniture across all rooms and categories." },
              { step: "02", title: "Select", desc: "Add pieces to your quote cart. Choose materials, finishes, and custom dimensions." },
              { step: "03", title: "Request", desc: "Submit your quote. We'll respond with pricing, lead times, and material options." },
            ].map((item) => (
              <div key={item.step} style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontWeight: 300,
                    fontSize: "64px",
                    lineHeight: 1,
                    color: "var(--border)",
                    marginBottom: "16px",
                  }}
                >
                  {item.step}
                </div>
                <h3
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontWeight: 400,
                    fontSize: "22px",
                    marginBottom: "12px",
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: "13px",
                    lineHeight: 1.85,
                    color: "var(--muted-foreground)",
                    maxWidth: "24ch",
                    margin: "0 auto",
                  }}
                >
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
