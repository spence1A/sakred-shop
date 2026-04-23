import { Link } from "wouter";
import { ArrowRight } from "lucide-react";

export default function Footer() {
  const categories = [
    { label: "Living", href: "/catalog?category=living" },
    { label: "Dining", href: "/catalog?category=dining" },
    { label: "Bedroom", href: "/catalog?category=bedroom" },
    { label: "Bath", href: "/catalog?category=bath" },
    { label: "Home Office", href: "/catalog?category=home-office" },
    { label: "Outdoor", href: "/catalog?category=outdoor" },
  ];

  return (
    <footer className="border-t border-border bg-card/30 mt-auto">
      <div className="container py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          {/* Brand */}
          <div>
            <h4 className="text-xl tracking-[0.25em] uppercase font-bold mb-4">Sakred</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Luxury furniture sourcing and quote management. Curated with precision, delivered with care.
            </p>
          </div>

          {/* Collections */}
          <div>
            <h5 className="text-xs tracking-widest uppercase text-muted-foreground mb-4">Collections</h5>
            <ul className="space-y-2">
              {categories.map((cat) => (
                <li key={cat.href}>
                  <Link href={cat.href}>
                    <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      {cat.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quote */}
          <div>
            <h5 className="text-xs tracking-widest uppercase text-muted-foreground mb-4">Request a Quote</h5>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Browse our catalog, add items to your quote cart, and submit your request. We'll be in touch.
            </p>
            <Link href="/catalog">
              <span className="text-sm text-foreground border-b border-foreground/30 hover:border-foreground transition-colors cursor-pointer pb-0.5">
                Browse Catalog
                <ArrowRight className="inline-block ml-1 w-3 h-3" />
              </span>
            </Link>
          </div>
        </div>

        <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground tracking-wide">
            &copy; {new Date().getFullYear()} Sakred. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground tracking-wide">
            Premium Furniture Sourcing
          </p>
        </div>
      </div>
    </footer>
  );
}
