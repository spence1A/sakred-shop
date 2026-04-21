import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { ShoppingCart, Menu, X } from "lucide-react";
import { useState } from "react";

export default function Home() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: products } = trpc.products.list.useQuery({ limit: 6 });

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="container flex items-center justify-between py-4">
          <Link href="/">
            <a className="text-2xl font-bold tracking-tight">Sakred</a>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            {categories?.slice(0, 3).map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <a className="text-sm hover:text-accent transition-colors">{cat.name}</a>
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <Link href="/quote-cart">
              <a className="relative p-2 hover:text-accent transition-colors">
                <ShoppingCart className="w-5 h-5" />
              </a>
            </Link>
            {user && user.role === "admin" && (
              <Link href="/admin/quotes">
                <a className="text-sm text-accent hover:underline">Admin</a>
              </Link>
            )}
            <button
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card p-4 space-y-3">
            {categories?.map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <a className="block text-sm hover:text-accent transition-colors py-2">
                  {cat.name}
                </a>
              </Link>
            ))}
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative py-20 md:py-32 border-b border-border">
        <div className="container">
          <div className="max-w-2xl">
            <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
              Luxury Furniture Curated with Precision
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Discover an exquisite collection of handcrafted furniture pieces. Request quotes and elevate your spaces.
            </p>
            <div className="flex gap-4">
              <Link href="/catalog">
                <a>
                  <Button size="lg" className="bg-accent hover:bg-accent/90">
                    Browse Catalog
                  </Button>
                </a>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 md:py-32">
        <div className="container">
          <h2 className="text-4xl font-bold mb-12">Featured Collection</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products?.map((product) => {
              const images = product.images ? JSON.parse(product.images) : [];
              return (
                <Link key={product.id} href={`/product/${product.slug}`}>
                  <a className="group">
                    <div className="relative overflow-hidden bg-card rounded-lg aspect-square mb-4 border border-border">
                      {images[0] ? (
                        <img
                          src={images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          No image
                        </div>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold mb-2 group-hover:text-accent transition-colors">
                      {product.name}
                    </h3>
                    {product.price && (
                      <p className="text-sm text-muted-foreground">{product.price}</p>
                    )}
                    {product.sku && (
                      <p className="text-xs text-muted-foreground/60 mt-1">SKU: {product.sku}</p>
                    )}
                  </a>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 md:py-32 border-t border-border bg-card/50">
        <div className="container">
          <h2 className="text-4xl font-bold mb-12">Shop by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories?.map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <a className="p-6 border border-border rounded-lg hover:bg-background transition-colors text-center">
                  <p className="font-semibold text-sm">{cat.name}</p>
                </a>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 bg-card/30">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold mb-4">Sakred</h4>
              <p className="text-sm text-muted-foreground">
                Premium furniture quotes and sourcing made simple.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Shop</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {categories?.slice(0, 3).map((cat) => (
                  <li key={cat.id}>
                    <Link href={`/catalog?category=${cat.slug}`}>
                      <a className="hover:text-foreground transition-colors">{cat.name}</a>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">About</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">Privacy</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Terms</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2026 Sakred. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
