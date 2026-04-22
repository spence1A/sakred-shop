import { Link, useLocation } from "wouter";
import { ShoppingCart, Moon, Sun, Menu, X } from "lucide-react";
import { useState } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useQuoteCart } from "@/hooks/useQuoteCart";

export default function Navbar() {
  const [location] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: categories } = trpc.categories.list.useQuery();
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
    <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container flex items-center justify-between py-4">
        {/* Logo */}
        <Link href="/">
          <span className="text-2xl tracking-[0.25em] uppercase font-bold cursor-pointer select-none">
            Sakred
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <span className="text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                {link.label}
              </span>
            </Link>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-muted transition-colors"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* Quote cart */}
          <Link href="/quote-cart">
            <span className="relative p-2 rounded-full hover:bg-muted transition-colors cursor-pointer block">
              <ShoppingCart className="w-4 h-4" />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-accent text-accent-foreground text-[10px] font-bold flex items-center justify-center">
                  {count > 9 ? "9+" : count}
                </span>
              )}
            </span>
          </Link>

          {/* Admin link */}
          {user?.role === "admin" && (
            <Link href="/admin/quotes">
              <span className="text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors cursor-pointer hidden md:block">
                Admin
              </span>
            </Link>
          )}

          {/* Mobile menu button */}
          <button
            className="lg:hidden p-2 rounded-full hover:bg-muted transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-background">
          <div className="container py-4 space-y-1">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <span
                  className="block py-3 text-sm tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors cursor-pointer border-b border-border/50 last:border-0"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </span>
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link href="/admin/quotes">
                <span
                  className="block py-3 text-sm tracking-widest uppercase text-accent hover:text-accent/80 transition-colors cursor-pointer"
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
