import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useSearch, Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal, X, Search, Hammer, Clock, Ruler, Palette, Plus } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useQuoteCart } from "@/hooks/useQuoteCart";
import { toast } from "sonner";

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

// ── CatalogCard: product card with image slideshow ──
type CatalogCardProps = {
  product: { id: number; name: string; slug: string; images: string | null };
  images: string[];
  onSaveScroll: () => void;
  onAddToCart: () => void;
};

function CatalogCard({ product, images, onSaveScroll, onAddToCart }: CatalogCardProps) {
  const [imgIdx, setImgIdx] = useState(0);
  const [hasChanged, setHasChanged] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length > 1) { setImgIdx((i) => (i + 1) % images.length); setHasChanged(true); }
  };
  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length > 1) { setImgIdx((i) => (i - 1 + images.length) % images.length); setHasChanged(true); }
  };

  const thumb = images[imgIdx] || null;

  return (
    <div>
      {/* Preload all images so switching is instant */}
      {images.slice(1).map((src) => <link key={src} rel="preload" as="image" href={src} />)}
      <Link href={`/product/${product.slug}`} onClick={onSaveScroll}>
        <div className="group cursor-pointer">
          {/* Square image with slideshow */}
          <div
            style={{ position: "relative", overflow: "hidden", background: "#FFFFFF", aspectRatio: "1 / 1", marginBottom: "14px" }}
            onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchStartX.current;
              if (Math.abs(dx) > 40) { dx < 0 ? setImgIdx((i) => (i + 1) % images.length) : setImgIdx((i) => (i - 1 + images.length) % images.length); setHasChanged(true); }
              touchStartX.current = null;
            }}
          >
            {thumb ? (
              <img
                src={thumb}
                alt={product.name}
                style={{ width: "100%", height: "100%", objectFit: "contain", transition: "opacity 0.15s ease" }}
                loading="lazy"
              />
            ) : (
              <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", position: "absolute", inset: 0, fontFamily: "monospace", fontSize: "11px", color: "var(--muted-foreground)" }}>[ image ]</div>
            )}
            {/* Slim semi-transparent edge clickers — only if multiple images */}
            {images.length > 1 && (
              <>
                <button
                  onClick={goPrev}
                  aria-label="Previous image"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "22%", background: "linear-gradient(to right, rgba(255,255,255,0.18), transparent)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "flex-start", paddingLeft: "8px", color: "rgba(0,0,0,0.45)", fontSize: "13px" }}
                >
                  ‹
                </button>
                <button
                  onClick={goNext}
                  aria-label="Next image"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "22%", background: "linear-gradient(to left, rgba(255,255,255,0.18), transparent)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: "8px", color: "rgba(0,0,0,0.45)", fontSize: "13px" }}
                >
                  ›
                </button>
                {/* Dot indicators — only after first image change */}
                {hasChanged && (
                  <div style={{ position: "absolute", bottom: "8px", left: "50%", transform: "translateX(-50%)", display: "flex", gap: "5px" }}>
                    {images.map((_, i) => (
                      <span key={i} style={{ width: "4px", height: "4px", borderRadius: "50%", background: i === imgIdx ? "rgba(0,0,0,0.6)" : "rgba(0,0,0,0.2)", transition: "background 0.2s" }} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
          {/* Product info */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
            <h3 className="line-clamp-2" style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 400, fontSize: "18px", lineHeight: 1.25, margin: 0, flex: 1 }}>
              {product.name}
            </h3>
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAddToCart(); }}
              className="hover:opacity-60 transition-opacity flex-shrink-0"
              aria-label={`Add ${product.name} to quote cart`}
              style={{ background: "none", border: "1px solid var(--border)", cursor: "pointer", padding: "5px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--foreground)" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--foreground)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--background)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "none"; (e.currentTarget as HTMLButtonElement).style.color = "var(--foreground)"; }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </Link>
    </div>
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
  // Quote cart
  const { addItem } = useQuoteCart();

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

      {/* Mobile-only collections row — desktop collections are in the morphing navbar */}
      <div className="lg:hidden" style={{ borderBottom: "1px solid var(--border)", background: "var(--background)" }}>
        <div className="container" style={{ paddingTop: 0, paddingBottom: 0 }}>
          <div style={{ display: "flex", alignItems: "center", overflowX: "auto", gap: 0 }}>
            <Link href="/catalog">
              <span style={{ display: "inline-block", fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.18em", textTransform: "uppercase", padding: "14px 14px 14px 0", color: !categorySlug ? "var(--foreground)" : "var(--muted-foreground)", fontWeight: !categorySlug ? 500 : 400, borderBottom: !categorySlug ? "2px solid var(--foreground)" : "2px solid transparent", whiteSpace: "nowrap" }}>
                All
              </span>
            </Link>
            {topLevelCats.map((cat) => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                <span style={{ display: "inline-block", fontFamily: "'Jost', sans-serif", fontSize: "11px", letterSpacing: "0.18em", textTransform: "uppercase", padding: "14px 12px", color: categorySlug === cat.slug ? "var(--foreground)" : "var(--muted-foreground)", fontWeight: categorySlug === cat.slug ? 500 : 400, borderBottom: categorySlug === cat.slug ? "2px solid var(--foreground)" : "2px solid transparent", whiteSpace: "nowrap" }}>
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1" style={{ paddingTop: "40px", paddingBottom: "80px" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 24px" }}>
          {/* Main content — full width, no sidebar */}
          <div className="min-w-0">
            {/* No filter chips or item count — removed per design */}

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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" style={{ gap: "32px 20px" }}>
                  {allProducts.map((product) => {
                    const images = product.images ? JSON.parse(product.images) : [];
                    return (
                      <CatalogCard
                        key={product.id}
                        product={product}
                        images={images}
                        onSaveScroll={saveScroll}
                        onAddToCart={() => {
                          addItem({
                            productId: product.id,
                            quantity: 1,
                            productName: product.name,
                            productImage: images[0] || undefined,
                            productSlug: product.slug,
                          });
                          toast.success(`${product.name} added to quote cart`);
                        }}
                      />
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

      <Footer hideWordmark />
    </div>
  );
}
