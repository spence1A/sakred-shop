import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// Clean SVG diamond mark — replaces all emoji/glyph usage
function DiamondMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" />
    </svg>
  );
}

// Category icon map using clean SVG paths
const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  living: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <polyline strokeLinecap="round" strokeLinejoin="round" points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  dining: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  ),
  bedroom: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2 20v-6a2 2 0 012-2h16a2 2 0 012 2v6M2 14V9a2 2 0 012-2h4V5a1 1 0 011-1h6a1 1 0 011 1v2h4a2 2 0 012 2v5" />
    </svg>
  ),
  bath: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h16M4 12V6a2 2 0 012-2h2M20 12v6a2 2 0 01-2 2H6a2 2 0 01-2-2v0" />
    </svg>
  ),
  "home-office": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5" aria-hidden="true">
      <rect x="2" y="7" width="20" height="14" rx="2" strokeLinecap="round" strokeLinejoin="round" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
    </svg>
  ),
  outdoor: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a7 7 0 017 7c0 5-7 13-7 13S5 14 5 9a7 7 0 017-7z" />
      <circle cx="12" cy="9" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

export default function Home() {
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: featuredProducts } = trpc.products.list.useQuery({ limit: 8 });

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border min-h-[70vh] flex items-center">
        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/manus-storage/sakred-hero_9bb7b584.jpg')" }}
          aria-hidden="true"
        >
          <div className="absolute inset-0" style={{ background: 'rgba(15, 10, 5, 0.65)' }} />
        </div>

        <div className="relative container py-24 md:py-40">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-6">
              <DiamondMark className="w-3 h-3 text-amber-300/80" />
              <p className="text-xs tracking-[0.3em] uppercase text-white/60">
                Luxury Furniture Sourcing
              </p>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold leading-[1.05] mb-8 text-white">
              Curated with<br />
              <span className="italic font-normal">precision.</span>
            </h1>
            <p className="text-lg text-white/70 max-w-xl mb-10 leading-relaxed">
              Discover an exquisite collection of handcrafted furniture. Browse, select, and submit your quote — we handle the rest.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/catalog">
                <Button size="lg" className="tracking-widest uppercase text-xs px-8 py-6 bg-amber-700/90 hover:bg-amber-700 text-white border-0">
                  Browse Catalog
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <Link href="/quote-cart">
                <Button size="lg" variant="outline" className="tracking-widest uppercase text-xs px-8 py-6 border-white/30 text-white hover:bg-white/10 bg-transparent">
                  View Quote Cart
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 md:py-28 border-b border-border">
        <div className="container">
          <div className="flex items-end justify-between mb-12">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <DiamondMark className="w-2.5 h-2.5 text-accent" />
                <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground">Collections</p>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold">Shop by Room</h2>
            </div>
            <Link href="/catalog">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer hidden md:flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories?.map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <div className="group border border-border rounded-lg p-6 hover:bg-card hover:border-foreground/20 transition-all duration-300 text-center cursor-pointer">
                  <div className="flex justify-center mb-3 text-muted-foreground group-hover:text-foreground transition-colors">
                    {CATEGORY_ICONS[cat.slug] || <DiamondMark className="w-5 h-5" />}
                  </div>
                  <p className="text-xs tracking-widest uppercase font-semibold">{cat.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 md:py-28 border-b border-border">
        <div className="container">
          <div className="flex items-end justify-between mb-12">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <DiamondMark className="w-2.5 h-2.5 text-accent" />
                <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground">Featured</p>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold">New Arrivals</h2>
            </div>
            <Link href="/catalog">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer hidden md:flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts?.map((product) => {
              const images = product.images ? JSON.parse(product.images) : [];
              return (
                <Link key={product.id} href={`/product/${product.slug}`}>
                  <div className="group cursor-pointer">
                    <div className="relative overflow-hidden bg-card rounded-lg aspect-square mb-4 border border-border">
                      {images[0] ? (
                        <img
                          src={images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/20 gap-3">
                          <DiamondMark className="w-8 h-8" />
                          <p className="text-xs tracking-widest uppercase">Sakred</p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold leading-snug group-hover:text-accent transition-colors line-clamp-2">
                        {product.name}
                      </h3>
                      {product.sku && (
                        <p className="text-xs text-muted-foreground/60 tracking-wide">
                          SKU: {product.sku}
                        </p>
                      )}
                      {product.price ? (
                        <p className="text-sm font-semibold text-accent">{product.price}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground italic">Contact for pricing</p>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 md:py-28 bg-card/30">
        <div className="container">
          <div className="text-center mb-16">
            <div className="flex items-center justify-center gap-2 mb-3">
              <DiamondMark className="w-2.5 h-2.5 text-accent" />
              <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground">Process</p>
              <DiamondMark className="w-2.5 h-2.5 text-accent" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold">How It Works</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { step: "01", title: "Browse", desc: "Explore our curated catalog of luxury furniture across all categories." },
              { step: "02", title: "Select", desc: "Add items to your quote cart with desired quantities and specifications." },
              { step: "03", title: "Request", desc: "Submit your quote request and receive a personalized response." },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="text-4xl font-bold text-muted-foreground/20 mb-4">{item.step}</div>
                <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
