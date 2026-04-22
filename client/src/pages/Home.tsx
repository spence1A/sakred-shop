import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const CATEGORY_ICONS: Record<string, string> = {
  living: "🛋",
  dining: "🍽",
  bedroom: "🛏",
  bath: "🛁",
  "home-office": "💼",
  outdoor: "🌿",
};

export default function Home() {
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: featuredProducts } = trpc.products.list.useQuery({ limit: 8 });

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="container py-24 md:py-40">
          <div className="max-w-3xl">
            <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-6">
              Luxury Furniture Sourcing
            </p>
            <h1 className="text-5xl md:text-7xl font-bold leading-[1.05] mb-8">
              Curated with<br />
              <span className="italic font-normal">precision.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl mb-10 leading-relaxed">
              Discover an exquisite collection of handcrafted furniture. Browse, select, and submit your quote — we handle the rest.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/catalog">
                <Button size="lg" className="tracking-widest uppercase text-xs px-8 py-6">
                  Browse Catalog
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <Link href="/quote-cart">
                <Button size="lg" variant="outline" className="tracking-widest uppercase text-xs px-8 py-6">
                  View Quote Cart
                </Button>
              </Link>
            </div>
          </div>
        </div>
        {/* Decorative line */}
        <div className="absolute right-0 top-0 bottom-0 w-px bg-border hidden lg:block" />
      </section>

      {/* Categories */}
      <section className="py-20 md:py-28 border-b border-border">
        <div className="container">
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-3">Collections</p>
              <h2 className="text-3xl md:text-4xl font-bold">Shop by Room</h2>
            </div>
            <Link href="/catalog">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer hidden md:block">
                View all →
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories?.map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <div className="group border border-border rounded-lg p-6 hover:bg-card hover:border-foreground/20 transition-all duration-300 text-center cursor-pointer">
                  <div className="text-2xl mb-3">{CATEGORY_ICONS[cat.slug] || "✦"}</div>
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
              <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-3">Featured</p>
              <h2 className="text-3xl md:text-4xl font-bold">New Arrivals</h2>
            </div>
            <Link href="/catalog">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer hidden md:block">
                View all →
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
                        <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/30 gap-2">
                          <div className="text-4xl">✦</div>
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
            <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-3">Process</p>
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
