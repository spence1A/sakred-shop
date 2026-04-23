import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useSearch, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { proxyImageUrl } from "@/lib/imageProxy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SlidersHorizontal, X, Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const PAGE_SIZE = 24;

function DiamondMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" />
    </svg>
  );
}

export default function Catalog() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const categorySlug = params.get("category") || "";

  const [offset, setOffset] = useState(0);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const scrollRestoredRef = useRef(false);
  const SCROLL_KEY = `catalog-scroll-${categorySlug}-${debouncedSearch}`;

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: categories } = trpc.categories.list.useQuery();

  const selectedCategory = useMemo(
    () => categories?.find((c) => c.slug === categorySlug) || null,
    [categories, categorySlug]
  );

  // Reset when category or search changes
  useEffect(() => {
    setOffset(0);
    setAllProducts([]);
    scrollRestoredRef.current = false;
  }, [categorySlug, debouncedSearch]);

  // Save scroll position before navigating away
  useEffect(() => {
    const handleBeforeUnload = () => {
      sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [SCROLL_KEY]);

  // Restore scroll position after products load
  useEffect(() => {
    if (scrollRestoredRef.current || allProducts.length === 0) return;
    const saved = sessionStorage.getItem(SCROLL_KEY);
    if (saved) {
      const y = parseInt(saved, 10);
      // Small delay to let the DOM render
      requestAnimationFrame(() => {
        window.scrollTo({ top: y, behavior: 'instant' });
        scrollRestoredRef.current = true;
        sessionStorage.removeItem(SCROLL_KEY);
      });
    }
  }, [allProducts, SCROLL_KEY]);

  const { data: productsPage, isFetching } = trpc.products.list.useQuery({
    categoryId: selectedCategory?.id,
    limit: PAGE_SIZE,
    offset,
    search: debouncedSearch || undefined,
  });

  // Accumulate products as pages load
  useEffect(() => {
    if (!productsPage) return;
    if (offset === 0) {
      setAllProducts(productsPage);
    } else {
      setAllProducts((prev) => {
        const existingIds = new Set(prev.map((p: any) => p.id));
        const newItems = productsPage.filter((p: any) => !existingIds.has(p.id));
        return [...prev, ...newItems];
      });
    }
  }, [productsPage, offset]);

  const hasMore = (productsPage?.length ?? 0) === PAGE_SIZE;
  const topLevelCats = categories?.filter((c) => !c.parentId) || [];

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setDebouncedSearch("");
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      {/* Page header */}
      <div className="border-b border-border">
        <div className="container py-10">
          <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-2">
            {selectedCategory ? "Collection" : "All Collections"}
          </p>
          <div className="flex flex-col sm:flex-row sm:items-end gap-6">
            <h1 className="text-3xl md:text-4xl font-bold flex-1">
              {selectedCategory ? selectedCategory.name : "Catalog"}
            </h1>
            {/* Search bar */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search by name or SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 text-sm tracking-wide bg-card border-border"
              />
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 container py-10">
        <div className="flex gap-10">
          {/* Sidebar — desktop */}
          <aside className="hidden lg:block w-48 shrink-0">
            <div className="sticky top-24">
              <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">Collections</p>
              <ul className="space-y-0.5">
                <li>
                  <Link href="/catalog">
                    <span
                      className={`block py-2 text-sm transition-colors cursor-pointer border-b border-border/30 ${
                        !categorySlug
                          ? "text-foreground font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      All Products
                    </span>
                  </Link>
                </li>
                {topLevelCats.map((cat) => (
                  <li key={cat.id}>
                    <Link href={`/catalog?category=${cat.slug}`}>
                      <span
                        className={`block py-2 text-sm transition-colors cursor-pointer border-b border-border/30 ${
                          categorySlug === cat.slug
                            ? "text-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {cat.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Mobile filter bar */}
            <div className="lg:hidden flex items-center justify-between mb-6">
              <p className="text-sm text-muted-foreground">
                {allProducts.length} items
              </p>
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="flex items-center gap-2 text-sm border border-border rounded-lg px-4 py-2 hover:bg-card transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filter
              </button>
            </div>

            {/* Mobile sidebar drawer */}
            {sidebarOpen && (
              <div className="lg:hidden fixed inset-0 z-50 bg-background p-6 overflow-y-auto">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-bold">Collections</h3>
                  <button onClick={() => setSidebarOpen(false)}>
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <ul className="space-y-0">
                  <li>
                    <Link href="/catalog">
                      <span
                        className="block py-4 text-base border-b border-border cursor-pointer"
                        onClick={() => setSidebarOpen(false)}
                      >
                        All Products
                      </span>
                    </Link>
                  </li>
                  {topLevelCats.map((cat) => (
                    <li key={cat.id}>
                      <Link href={`/catalog?category=${cat.slug}`}>
                        <span
                          className={`block py-4 text-base border-b border-border cursor-pointer ${
                            categorySlug === cat.slug ? "font-semibold" : "text-muted-foreground"
                          }`}
                          onClick={() => setSidebarOpen(false)}
                        >
                          {cat.name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Active filter chips */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {selectedCategory && (
                <>
                  <span className="text-xs tracking-widest uppercase text-muted-foreground">Filtering:</span>
                  <span className="flex items-center gap-1 bg-card border border-border rounded-full px-3 py-1 text-xs">
                    {selectedCategory.name}
                    <Link href={debouncedSearch ? `/catalog?q=${encodeURIComponent(debouncedSearch)}` : "/catalog"}>
                      <X className="w-3 h-3 ml-1 cursor-pointer hover:text-destructive" />
                    </Link>
                  </span>
                </>
              )}
              {debouncedSearch && (
                <>
                  {!selectedCategory && <span className="text-xs tracking-widest uppercase text-muted-foreground">Search:</span>}
                  <span className="flex items-center gap-1 bg-card border border-border rounded-full px-3 py-1 text-xs">
                    &ldquo;{debouncedSearch}&rdquo;
                    <button onClick={clearSearch}>
                      <X className="w-3 h-3 ml-1 cursor-pointer hover:text-destructive" />
                    </button>
                  </span>
                </>
              )}
            </div>

            {/* Product count */}
            {allProducts.length > 0 && (
              <p className="text-xs text-muted-foreground tracking-widest uppercase mb-6">
                {allProducts.length}{hasMore ? "+" : ""} items
              </p>
            )}

            {/* Product grid */}
            {allProducts.length === 0 && !isFetching ? (
              <div className="text-center py-24 text-muted-foreground">
                <div className="flex justify-center mb-4 opacity-20">
                  <DiamondMark className="w-10 h-10" />
                </div>
                <p className="text-sm tracking-widest uppercase">
                  {debouncedSearch ? `No results for "${debouncedSearch}"` : "No products found"}
                </p>
                {debouncedSearch && (
                  <button
                    onClick={clearSearch}
                    className="mt-4 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {allProducts.map((product) => {
                    const images = product.images ? JSON.parse(product.images) : [];
                    return (
                      <Link key={product.id} href={`/product/${product.slug}`} onClick={() => sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))}>
                        <div className="group cursor-pointer">
                          <div className="relative overflow-hidden bg-card rounded-lg aspect-square mb-4 border border-border">
                            {images[0] ? (
                              <img
                                src={images[0]}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                loading="lazy"
                                onLoad={(e) => { const el = e.target as HTMLImageElement; if (el.naturalWidth === 0) { el.style.display = 'none'; (el.nextElementSibling as HTMLElement)?.classList.remove('hidden'); } }}
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden'); }}
                              />
                            ) : null}
                            <div className={`w-full h-full flex flex-col items-center justify-center text-muted-foreground/20 gap-3 ${images[0] ? 'hidden' : ''}`}>
                              <DiamondMark className="w-8 h-8" />
                              <p className="text-xs tracking-widest uppercase">Sakred</p>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-sm font-semibold leading-snug group-hover:text-accent transition-colors line-clamp-2">
                              {product.name}
                            </h3>
                            {product.sku && (
                              <p className="text-xs text-muted-foreground/50 tracking-wide">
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

                {/* Load more */}
                {hasMore && (
                  <div className="text-center mt-12">
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                      disabled={isFetching}
                      className="tracking-widest uppercase text-xs px-10"
                    >
                      {isFetching ? "Loading..." : "Load More"}
                    </Button>
                  </div>
                )}

                {!hasMore && allProducts.length > 0 && (
                  <p className="text-center mt-12 text-xs text-muted-foreground tracking-widest uppercase">
                    All {allProducts.length} items shown
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
