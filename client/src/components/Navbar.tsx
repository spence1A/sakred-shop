import { Link, useLocation } from "wouter";
import { Moon, Sun, Menu, X } from "lucide-react";
import { useState } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { useQuoteCart } from "@/hooks/useQuoteCart";

export default function Navbar() {
  const [location] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { count } = useQuoteCart();

  const navLinks = [
    { label: "Living", href: "/catalog?category=living" },
    { label: "Dining", href: "/catalog?category=dining" },
    { label: "Bedroom", href: "/catalog?category=bedroom" },
    { label: "Bath", href: "/catalog?category=bath" },
    { label: "Home Office", href: "/catalog?category=home-office" },
    { label: "Outdoor", href: "/catalog?category=outdoor" },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-background/98 backdrop-blur-sm border-b border-border/60">
      <div className="container flex items-center justify-between h-14 md:h-16">

        {/* Wordmark */}
        <Link href="/">
          <span
            className="cursor-pointer select-none tracking-[0.28em] uppercase text-foreground"
            style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: "clamp(14px, 2.5vw, 17px)" }}
          >
            Sakred
          </span>
        </Link>

        {/* Desktop category nav — centered */}
        <div className="hidden lg:flex items-center gap-7">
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

        {/* Right actions */}
        <div className="flex items-center gap-4 md:gap-5">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-1.5 hover:opacity-60 transition-opacity"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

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
    </nav>
  );
}
