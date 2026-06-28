import { Link } from "wouter";

export default function Footer() {
  const categories = [
    { label: "Living", href: "/catalog?category=living" },
    { label: "Dining", href: "/catalog?category=dining" },
    { label: "Bedroom", href: "/catalog?category=bedroom" },
    { label: "Bath", href: "/catalog?category=bath" },
    { label: "Home Office", href: "/catalog?category=home-office" },
    { label: "Outdoor", href: "/catalog?category=outdoor" },
  ];

  const labelStyle: React.CSSProperties = {
    fontFamily: "'Jost', sans-serif",
    fontSize: "10px",
    letterSpacing: "0.26em",
    textTransform: "uppercase" as const,
    fontWeight: 400,
    color: "var(--muted-foreground)",
    marginBottom: "18px",
    display: "block",
  };

  const linkStyle: React.CSSProperties = {
    fontFamily: "'Jost', sans-serif",
    fontSize: "13px",
    letterSpacing: "0.06em",
    color: "var(--muted-foreground)",
    display: "block",
    paddingBottom: "8px",
    transition: "color 0.15s",
  };

  return (
    <footer
      style={{
        borderTop: "1px solid var(--border)",
        background: "var(--background)",
        marginTop: "auto",
      }}
    >
      <div className="container" style={{ paddingTop: "72px", paddingBottom: "48px" }}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-14">

          {/* Brand column */}
          <div>
            <div
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontWeight: 400,
                fontSize: "28px",
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "var(--foreground)",
                marginBottom: "16px",
              }}
            >
              Sakred
            </div>
            <p
              style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: "13px",
                lineHeight: "1.85",
                color: "var(--muted-foreground)",
                maxWidth: "28ch",
              }}
            >
              Furniture and objects made slowly, in small numbers, from honest materials. Pieces meant to be lived with for a lifetime.
            </p>
          </div>

          {/* Collections column */}
          <div>
            <span style={labelStyle}>Collections</span>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {categories.map((cat) => (
                <li key={cat.href}>
                  <Link href={cat.href}>
                    <span
                      className="hover:text-foreground transition-colors cursor-pointer"
                      style={linkStyle}
                    >
                      {cat.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Request column */}
          <div>
            <span style={labelStyle}>Request a Quote</span>
            <p
              style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: "13px",
                lineHeight: "1.85",
                color: "var(--muted-foreground)",
                marginBottom: "20px",
                maxWidth: "28ch",
              }}
            >
              Browse the collection, add pieces to your quote cart, and submit your request. We'll be in touch with pricing and availability.
            </p>
            <Link href="/catalog">
              <span
                className="cursor-pointer hover:opacity-70 transition-opacity"
                style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.20em",
                  textTransform: "uppercase",
                  color: "var(--foreground)",
                  borderBottom: "1px solid var(--foreground)",
                  paddingBottom: "3px",
                }}
              >
                Browse Collection
              </span>
            </Link>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            borderTop: "1px solid var(--border)",
            paddingTop: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
          className="md:flex-row md:justify-between md:items-center"
        >
          <p
            style={{
              fontFamily: "'Jost', sans-serif",
              fontSize: "11px",
              letterSpacing: "0.12em",
              color: "var(--muted-foreground)",
            }}
          >
            &copy; {new Date().getFullYear()} Sakred. All rights reserved.
          </p>
          <p
            style={{
              fontFamily: "'Jost', sans-serif",
              fontSize: "11px",
              letterSpacing: "0.12em",
              color: "var(--muted-foreground)",
            }}
          >
            Modern Heirlooms — Est. MMXXVI
          </p>
        </div>
      </div>
    </footer>
  );
}
