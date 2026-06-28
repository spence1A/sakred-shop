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
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const rowStyle: React.CSSProperties = {
    display: "flex",
    gap: "16px",
    paddingBottom: "20px",
    borderBottom: "1px solid var(--border)",
    marginBottom: "20px",
  };
  const iconStyle: React.CSSProperties = {
    width: "28px",
    height: "28px",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "var(--accent)",
    marginTop: "2px",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-md overflow-hidden"
        style={{ background: "var(--background)", border: "1px solid var(--border)", borderRadius: "0" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: "28px 28px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: "'Jost', sans-serif", fontSize: "10px", letterSpacing: "0.28em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "8px" }}>Custom Order</div>
            <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 300, fontSize: "26px", margin: 0, lineHeight: 1.15 }}>Every piece is made for you</h2>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", color: "var(--muted-foreground)", lineHeight: 1 }} aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "24px 28px" }}>
          <div style={rowStyle}>
            <div style={iconStyle}><Palette className="w-4 h-4" /></div>
            <div>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: "12px", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "6px", fontWeight: 500 }}>Choose Your Materials</p>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: "13px", lineHeight: 1.8, color: "var(--muted-foreground)", margin: 0 }}>
                Every piece is made to order. When you request a quote, we'll present the full palette — wood species, fabrics, leather grades, stone finishes, and hardware — with swatches.
              </p>
            </div>
          </div>

          <div style={rowStyle}>
            <div style={iconStyle}><Clock className="w-4 h-4" /></div>
            <div>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: "12px", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "6px", fontWeight: 500 }}>45+ Day Lead Times</p>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: "13px", lineHeight: 1.8, color: "var(--muted-foreground)", margin: 0 }}>
                Each piece is handcrafted overseas and shipped directly to you. Plan for 45 days or more. Your quote will include an estimated timeline and full shipping cost.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "16px" }}>
            <div style={iconStyle}><Ruler className="w-4 h-4" /></div>
            <div>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: "12px", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "6px", fontWeight: 500 }}>Alternate Dimensions</p>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: "13px", lineHeight: 1.8, color: "var(--muted-foreground)", margin: 0 }}>
                Many pieces can be produced in custom sizes. Alternate dimensions are available and will be reflected as an adjusted price in your quote.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div style={{ padding: "0 28px 28px" }}>
          <button
            onClick={onClose}
            style={{
              width: "100%",
              padding: "14px",
              background: "var(--foreground)",
              color: "var(--background)",
              border: "none",
              cursor: "pointer",
              fontFamily: "'Jost', sans-serif",
              fontSize: "11px",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              fontWeight: 400,
            }}
          >
            Got It — Browse the Collection
          </button>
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
    <div className="min-h-screen flex flex-col" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      {showCustomOrderPopup && (
        <CustomOrderPopup onClose={dismissCustomOrderPopup} />
      )}

      <Navbar />

      {/* Page header */}
      <div style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="container" style={{ paddingTop: "40px", paddingBottom: "32px" }}>
          <div
            style={{
              fontFamily: "'Jost', sans-serif",
              fontSize: "10px",
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "var(--accent)",
              marginBottom: "10px",
            }}
          >
            {selectedCategory ? "Collection" : "All Collections"}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            <h1
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontWeight: 300,
                fontSize: "clamp(2rem, 5vw, 3.2rem)",
                margin: 0,
                flex: 1,
                lineHeight: 1.1,
              }}
            >
              {selectedCategory ? selectedCategory.name : "The Collection"}
            </h1>
            {/* Search bar */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 text-sm tracking-wide"
                style={{ borderRadius: 0, fontFamily: "'Jost', sans-serif", fontSize: "13px" }}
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

      <div className="flex-1 container" style={{ paddingTop: "40px", paddingBottom: "80px" }}>
        <div className="flex gap-12">
          {/* Sidebar — desktop */}
          <aside className="hidden lg:block w-44 shrink-0">
            <div className="sticky top-24">
              <div
                style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "10px",
                  letterSpacing: "0.28em",
                  textTransform: "uppercase",
                  color: "var(--muted-foreground)",
                  marginBottom: "20px",
                }}
              >
                Collections
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                <li>
                  <Link href="/catalog">
                    <span
                      className="block cursor-pointer transition-colors"
                      style={{
                        fontFamily: "'Jost', sans-serif",
                        fontSize: "13px",
                        padding: "9px 0",
                        borderBottom: "1px solid var(--border)",
                        color: !categorySlug ? "var(--foreground)" : "var(--muted-foreground)",
                        fontWeight: !categorySlug ? 500 : 400,
                        letterSpacing: "0.04em",
                      }}
                    >
                      All Products
                    </span>
                  </Link>
                </li>
                {topLevelCats.map((cat) => (
                  <li key={cat.id}>
                    <Link href={`/catalog?category=${cat.slug}`}>
                      <span
                        className="block cursor-pointer transition-colors"
                        style={{
                          fontFamily: "'Jost', sans-serif",
                          fontSize: "13px",
                          padding: "9px 0",
                          borderBottom: "1px solid var(--border)",
                          color: categorySlug === cat.slug ? "var(--foreground)" : "var(--muted-foreground)",
                          fontWeight: categorySlug === cat.slug ? 500 : 400,
                          letterSpacing: "0.04em",
                        }}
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
              <span
                style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "12px",
                  letterSpacing: "0.12em",
                  color: "var(--muted-foreground)",
                }}
              >
                {allProducts.length}{hasMore ? "+" : ""} items
              </span>
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  border: "1px solid var(--border)",
                  background: "transparent",
                  cursor: "pointer",
                  padding: "9px 16px",
                  fontFamily: "'Jost', sans-serif",
                  fontSize: "11px",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "var(--foreground)",
                }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filter
              </button>
            </div>

            {/* Mobile sidebar drawer */}
            {sidebarOpen && (
              <div className="lg:hidden fixed inset-0 z-50 overflow-y-auto" style={{ background: "var(--background)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 24px 20px", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 300, fontSize: "24px" }}>Collections</div>
                  <button onClick={() => setSidebarOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px" }}>
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <ul style={{ listStyle: "none", padding: "0 24px", margin: 0 }}>
                  <li>
                    <Link href="/catalog">
                      <span
                        className="block cursor-pointer"
                        style={{ fontFamily: "'Jost', sans-serif", fontSize: "14px", padding: "18px 0", borderBottom: "1px solid var(--border)", letterSpacing: "0.06em", color: "var(--foreground)" }}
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
                          className="block cursor-pointer"
                          style={{ fontFamily: "'Jost', sans-serif", fontSize: "14px", padding: "18px 0", borderBottom: "1px solid var(--border)", letterSpacing: "0.06em", color: categorySlug === cat.slug ? "var(--foreground)" : "var(--muted-foreground)", fontWeight: categorySlug === cat.slug ? 500 : 400 }}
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
                  <span style={{ fontFamily: "'Jost', sans-serif", fontSize: "10px", letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--muted-foreground)" }}>Filtering:</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", border: "1px solid var(--border)", padding: "4px 12px", fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.10em" }}>
                    {selectedCategory.name}
                    <Link href={debouncedSearch ? `/catalog?q=${encodeURIComponent(debouncedSearch)}` : "/catalog"}>
                      <X className="w-3 h-3 cursor-pointer" style={{ opacity: 0.6 }} />
                    </Link>
                  </span>
                </>
              )}
              {debouncedSearch && (
                <>
                  {!selectedCategory && <span style={{ fontFamily: "'Jost', sans-serif", fontSize: "10px", letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--muted-foreground)" }}>Search:</span>}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", border: "1px solid var(--border)", padding: "4px 12px", fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.10em" }}>
                    &ldquo;{debouncedSearch}&rdquo;
                    <button onClick={clearSearch} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                      <X className="w-3 h-3" style={{ opacity: 0.6 }} />
                    </button>
                  </span>
                </>
              )}
            </div>

            {/* Product count — desktop */}
            {allProducts.length > 0 && (
              <div className="hidden lg:block" style={{ fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--muted-foreground)", marginBottom: "24px" }}>
                {allProducts.length}{hasMore ? "+" : ""} items
              </div>
            )}

            {/* Product grid */}
            {allProducts.length === 0 && !isFetching ? (
              <div style={{ textAlign: "center", padding: "80px 0", color: "var(--muted-foreground)" }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 300, fontSize: "28px", marginBottom: "12px" }}>
                  {debouncedSearch ? `No results for "${debouncedSearch}"` : "No pieces found"}
                </div>
                {debouncedSearch && (
                  <button
                    onClick={clearSearch}
                    style={{ fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.18em", textTransform: "uppercase", background: "none", border: "none", cursor: "pointer", color: "var(--muted-foreground)", textDecoration: "underline", textUnderlineOffset: "4px" }}
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" style={{ gap: "40px 28px" }}>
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
                          {/* Tall 3:4 image */}
                          <div
                            style={{
                              position: "relative",
                              overflow: "hidden",
                              background: "var(--muted)",
                              aspectRatio: "3 / 4",
                              marginBottom: "16px",
                            }}
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={product.name}
                                style={{ width: "100%", height: "100%", objectFit: "contain", padding: "10px", transition: "transform 0.7s cubic-bezier(0.22,1,0.36,1)" }}
                                className="group-hover:scale-105"
                                loading="lazy"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = "none";
                                  const fb = (e.target as HTMLImageElement).nextElementSibling as HTMLElement | null;
                                  if (fb) fb.style.display = "flex";
                                }}
                              />
                            ) : null}
                            <div
                              style={{
                                display: thumb ? "none" : "flex",
                                width: "100%",
                                height: "100%",
                                alignItems: "center",
                                justifyContent: "center",
                                position: "absolute",
                                inset: 0,
                                fontFamily: "monospace",
                                fontSize: "11px",
                                letterSpacing: "0.10em",
                                color: "var(--muted-foreground)",
                              }}
                            >
                              [ image ]
                            </div>
                          </div>
                          {/* Product info */}
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px" }}>
                            <h3
                              className="line-clamp-2"
                              style={{
                                fontFamily: "'Cormorant Garamond', serif",
                                fontWeight: 400,
                                fontSize: "18px",
                                lineHeight: 1.25,
                                margin: 0,
                                flex: 1,
                              }}
                            >
                              {product.name}
                            </h3>
                            <span
                              style={{
                                fontFamily: "'Jost', sans-serif",
                                fontSize: "12px",
                                color: "var(--muted-foreground)",
                                whiteSpace: "nowrap",
                                flexShrink: 0,
                              }}
                            >
                              {product.price || "—"}
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* Infinite scroll sentinel */}
                <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />

                {/* Loading spinner */}
                {isFetching && allProducts.length > 0 && (
                  <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
                    <div className="w-5 h-5 border border-border border-t-foreground rounded-full animate-spin" />
                  </div>
                )}

                {/* Load More fallback */}
                {hasMore && !isFetching && allProducts.length > 0 && (
                  <div style={{ display: "flex", justifyContent: "center", marginTop: "48px" }}>
                    <button
                      onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                      style={{
                        padding: "13px 40px",
                        border: "1px solid var(--border)",
                        background: "transparent",
                        cursor: "pointer",
                        fontFamily: "'Jost', sans-serif",
                        fontSize: "11px",
                        letterSpacing: "0.20em",
                        textTransform: "uppercase",
                        color: "var(--foreground)",
                        transition: "border-color 0.2s",
                      }}
                    >
                      Load More
                    </button>
                  </div>
                )}

                {/* End of catalog */}
                {!hasMore && allProducts.length > 0 && (
                  <div style={{ textAlign: "center", marginTop: "48px", fontFamily: "'Jost', sans-serif", fontSize: "10px", letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--muted-foreground)" }}>
                    All {allProducts.length} pieces shown
                  </div>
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
