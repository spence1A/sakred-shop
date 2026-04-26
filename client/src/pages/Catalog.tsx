import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useSearch, Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal, X, Search, Hammer, Clock, Ruler, Palette } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const CUSTOM_ORDER_SEEN_KEY = "sakred-custom-order-seen";

function CustomOrderPopup({ onClose }: { onClose: () => void }) {
  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-0 sm:px-4"
      onClick={onClose}
    >
      {/* Sheet / Dialog */}
      <div
        className="relative w-full sm:max-w-lg bg-card text-card-foreground rounded-t-2xl sm:rounded-2xl shadow-2xl border border-border overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Hammer className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Everything is Custom Built</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Here's what that means for your order</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground shrink-0 mt-0.5"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
              <Palette className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div>
              <p className="text-sm font-semibold mb-0.5">Choose Your Materials</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every piece is made to order. When you request a quote, we'll present you with the full palette of available wood species, fabric options, leather grades, stone finishes, and hardware — complete with swatches — so you can customize to match your space perfectly.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <div>
              <p className="text-sm font-semibold mb-0.5">45+ Day Lead Times</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Because each piece is handcrafted overseas and shipped directly to you, plan for 45 days or more from order confirmation to delivery. Your quote will include an estimated timeline and full shipping cost.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-green-500/10 flex items-center justify-center shrink-0 mt-0.5">
              <Ruler className="w-3.5 h-3.5 text-green-500" />
            </div>
            <div>
              <p className="text-sm font-semibold mb-0.5">Alternate Dimensions Available</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Many pieces can be produced in custom sizes to fit your exact space. Alternate dimensions are available and will be reflected as an adjusted price in your quote.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 pt-2">
          <Button
            className="w-full tracking-widest uppercase text-xs"
            onClick={onClose}
          >
            Got It — Browse the Catalog
          </Button>
        </div>
      </div>
    </div>
  );
}

const PAGE_SIZE = 24;

// Stable sessionStorage key helpers
function scrollKey(categorySlug: string, search: string) {
  return `catalog-scroll|${categorySlug}|${search}`;
}

function DiamondMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" />
    </svg>
  );
}

export default function Catalog() {
  const search = useSearch();
  const [location] = useLocation();
  const params = new URLSearchParams(search);
  const categorySlug = params.get("category") || "";

  const [offset, setOffset] = useState(0);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  // hasMore tracks whether the last fetched page was full — stable across re-renders
  const [hasMore, setHasMore] = useState(true);
  // Show custom-order popup once per session
  const [showCustomOrderPopup, setShowCustomOrderPopup] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Sentinel ref for IntersectionObserver
  const sentinelRef = useRef<HTMLDivElement>(null);
  // Guard: prevent double-triggering while a fetch is already in-flight
  const isFetchingRef = useRef(false);
  // Keep a ref of offset so the accumulate effect always sees the latest value
  const offsetRef = useRef(0);

  // Show custom order popup once per session
  useEffect(() => {
    if (!sessionStorage.getItem(CUSTOM_ORDER_SEEN_KEY)) {
      // Small delay so the catalog grid starts loading first
      const t = setTimeout(() => setShowCustomOrderPopup(true), 600);
      return () => clearTimeout(t);
    }
  }, []); // empty deps — only run on first mount

  const dismissCustomOrderPopup = useCallback(() => {
    sessionStorage.setItem(CUSTOM_ORDER_SEEN_KEY, "1");
    setShowCustomOrderPopup(false);
  }, []);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: categories } = trpc.categories.list.useQuery();

  // selectedCategory is only used for display (filter chip, sidebar highlight) — NOT for the query
  const selectedCategory = useMemo(
    () => categories?.find((c) => c.slug === categorySlug) || null,
    [categories, categorySlug]
  );

  // Reset when category or search changes
  useEffect(() => {
    offsetRef.current = 0;
    setOffset(0);
    setAllProducts([]);
    setHasMore(true);
    isFetchingRef.current = false;
  }, [categorySlug, debouncedSearch]);

  // Pass categorySlug directly — server resolves it to an ID.
  // This eliminates the race condition where selectedCategory?.id was undefined
  // until the categories query resolved, causing a second fetch that reset offset to 0.
  const { data: productsPage, isFetching } = trpc.products.list.useQuery({
    categorySlug: categorySlug || undefined,
    limit: PAGE_SIZE,
    offset,
    search: debouncedSearch || undefined,
  });

  // Keep isFetchingRef in sync so the observer closure always has the latest value
  useEffect(() => {
    isFetchingRef.current = isFetching;
  }, [isFetching]);

  // Keep offsetRef in sync whenever offset state changes
  useEffect(() => {
    offsetRef.current = offset;
  }, [offset]);

  // Accumulate products and update hasMore when a page arrives
  useEffect(() => {
    if (!productsPage) return;
    const pageIsFull = productsPage.length === PAGE_SIZE;
    setHasMore(pageIsFull);
    // Use offsetRef.current (always fresh) instead of the stale `offset` closure
    if (offsetRef.current === 0) {
      setAllProducts(productsPage);
    } else {
      setAllProducts((prev) => {
        const existingIds = new Set(prev.map((p: any) => p.id));
        const newItems = productsPage.filter((p: any) => !existingIds.has(p.id));
        return [...prev, ...newItems];
      });
    }
  }, [productsPage]); // intentionally omit offset — we only care when productsPage changes

  // ── Scroll position save/restore ──────────────────────────────────────────
  const SCROLL_KEY = scrollKey(categorySlug, debouncedSearch);

  // Save scroll position whenever the user clicks a product link
  const saveScroll = useCallback(() => {
    sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
  }, [SCROLL_KEY]);

  // Restore scroll position once products are loaded (only on first mount for this key)
  const scrollRestoredRef = useRef(false);
  useEffect(() => {
    // Reset the restored flag when the key changes (new category/search)
    scrollRestoredRef.current = false;
  }, [SCROLL_KEY]);

  useEffect(() => {
    if (scrollRestoredRef.current) return;
    if (allProducts.length === 0) return;
    const saved = sessionStorage.getItem(SCROLL_KEY);
    if (!saved) return;
    const y = parseInt(saved, 10);
    // Use a small delay to let the grid paint before scrolling
    const raf = requestAnimationFrame(() => {
      window.scrollTo({ top: y, behavior: "instant" });
      scrollRestoredRef.current = true;
      sessionStorage.removeItem(SCROLL_KEY);
    });
    return () => cancelAnimationFrame(raf);
  }, [allProducts, SCROLL_KEY]);

  // ── IntersectionObserver infinite scroll ──────────────────────────────────
  // Re-attach whenever hasMore OR isFetching changes so the observer always
  // has the latest state and retries after a fetch completes.
  useEffect(() => {
    if (!hasMore) return; // nothing left to load
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && !isFetchingRef.current) {
          setOffset((prev) => prev + PAGE_SIZE);
        }
      },
      {
        // Fire 400px before the sentinel enters the viewport
        rootMargin: "0px 0px 400px 0px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isFetching]); // re-attach after each fetch so missed triggers are retried

  const topLevelCats = categories?.filter((c) => !c.parentId) || [];

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setDebouncedSearch("");
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Custom order info popup — shown once per session */}
      {showCustomOrderPopup && (
        <CustomOrderPopup onClose={dismissCustomOrderPopup} />
      )}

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
                {allProducts.length}{hasMore ? "+" : ""} items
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

            {/* Product count — desktop */}
            {allProducts.length > 0 && (
              <p className="hidden lg:block text-xs text-muted-foreground tracking-widest uppercase mb-6">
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
                    const thumb = images[0] || null;
                    return (
                      <Link
                        key={product.id}
                        href={`/product/${product.slug}`}
                        onClick={saveScroll}
                      >
                        <div className="group cursor-pointer">
                          <div className="relative overflow-hidden bg-card rounded-lg aspect-square mb-4 border border-border">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                loading="lazy"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = "none";
                                  (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden");
                                }}
                              />
                            ) : null}
                            <div className={`w-full h-full flex flex-col items-center justify-center text-muted-foreground/20 gap-3 ${thumb ? "hidden" : ""}`}>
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

                {/* Infinite scroll sentinel — observed by IntersectionObserver */}
                <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />

                {/* Loading spinner shown while fetching next page */}
                {isFetching && allProducts.length > 0 && (
                  <div className="flex justify-center py-10">
                    <div className="w-6 h-6 border-2 border-border border-t-foreground rounded-full animate-spin" />
                  </div>
                )}

                {/* Load More button — reliable fallback for when IntersectionObserver doesn't fire */}
                {hasMore && !isFetching && allProducts.length > 0 && (
                  <div className="flex justify-center mt-10">
                    <button
                      onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                      className="px-8 py-3 text-xs tracking-[0.2em] uppercase border border-border hover:border-foreground hover:text-foreground text-muted-foreground transition-all duration-200"
                    >
                      Load More
                    </button>
                  </div>
                )}

                {/* End of catalog message */}
                {!hasMore && allProducts.length > 0 && (
                  <p className="text-center mt-10 text-xs text-muted-foreground tracking-widest uppercase">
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
