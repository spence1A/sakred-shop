import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { proxyImageUrl } from "@/lib/imageProxy";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ChevronLeft, Plus, Minus, ShoppingCart, Check, Info } from "lucide-react";
import { useQuoteCart } from "@/hooks/useQuoteCart";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

function DiamondMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" />
    </svg>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex justify-center">
      <div className="w-6 h-6 border-2 border-border border-t-foreground rounded-full animate-spin" />
    </div>
  );
}

/** Decode common HTML entities used by WooCommerce */
function decodeEntities(str: string): string {
  return str
    .replace(/&#8221;/g, "\u201d")
    .replace(/&#8220;/g, "\u201c")
    .replace(/&#8217;/g, "\u2019")
    .replace(/&#8216;/g, "\u2018")
    .replace(/&#189;/g, "\u00bd")
    .replace(/&#190;/g, "\u00be")
    .replace(/&#188;/g, "\u00bc")
    .replace(/&#8531;/g, "\u2153")
    .replace(/&#8532;/g, "\u2154")
    .replace(/&#8539;/g, "\u215b")
    .replace(/&#8540;/g, "\u215c")
    .replace(/&#8541;/g, "\u215d")
    .replace(/&#8542;/g, "\u215e")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

interface ParsedDescription {
  /** Lines before the Size section — product highlights / short description */
  shortLines: string[];
  /** The full size/dimensions block (everything from Size: through dimension lines) */
  sizeBlock: string;
  /** Feature lines (UV-protection, all-weather, etc.) */
  features: string[];
  /** Certificate value e.g. "SGS & CE" */
  certificate: string;
  /** Warranty value */
  warranty: string;
  /** Any remaining lines that don't fit the above */
  otherLines: string[];
}

/**
 * Parses a Ferly Living product description into structured sections.
 *
 * Ferly descriptions follow a consistent pattern:
 *   [optional short description lines]
 *   Size: / Size：
 *   [dimension lines]
 *   [feature line — comma-separated attributes]
 *   Certificate: ...
 *   Warranty: ...
 */
function parseProductDescription(raw: string): ParsedDescription {
  const result: ParsedDescription = {
    shortLines: [],
    sizeBlock: "",
    features: [],
    certificate: "",
    warranty: "",
    otherLines: [],
  };

  if (!raw) return result;

  const decoded = decodeEntities(raw);

  // Split into lines, normalise
  const lines = decoded
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  let inSizeBlock = false;
  const sizeLines: string[] = [];

  for (const line of lines) {
    const lower = line.toLowerCase();

    // Certificate line
    if (/^certificate\s*:/i.test(line)) {
      result.certificate = line.replace(/^certificate\s*:\s*/i, "").trim();
      inSizeBlock = false;
      continue;
    }

    // Warranty line
    if (/^warranty\s*:/i.test(line)) {
      result.warranty = line.replace(/^warranty\s*:\s*/i, "").trim();
      inSizeBlock = false;
      continue;
    }

    // Size header — starts the size block
    if (/^size[：:]/i.test(line) || /^sofa[：:]/i.test(line)) {
      inSizeBlock = true;
      // Keep the label if it has content after the colon
      const afterColon = line.replace(/^(size|sofa)[：:]\s*/i, "").trim();
      if (afterColon) sizeLines.push(afterColon);
      continue;
    }

    if (inSizeBlock) {
      // Dimension lines: contain numbers + units or measurement keywords
      const isDimLine = /\d/.test(line) && /[WwHhDdLl"'×xX\/\-\.]|cm|mm|inch|diam|weight|lbs|kg/i.test(line);
      // Feature line: comma-separated attributes (UV-protection, all-weather, etc.)
      const isFeatureLine = (line.match(/,/g) || []).length >= 2 && !/\d{2,}/.test(line);
      // End of size block: a plain text sentence without numbers
      const isNarrativeLine = !isDimLine && !isFeatureLine && line.length > 20 && /[a-z]{4,}/i.test(line);

      if (isDimLine) {
        sizeLines.push(line);
      } else if (isFeatureLine) {
        // Feature line signals end of size block
        inSizeBlock = false;
        result.features.push(...line.split(",").map(f => f.trim()).filter(f => f.length > 0));
      } else if (isNarrativeLine) {
        // Narrative line — end size block, treat as other
        inSizeBlock = false;
        result.otherLines.push(line);
      } else {
        sizeLines.push(line);
      }
      continue;
    }

    // Feature line outside size block (comma-separated, no numbers)
    const isFeatureLine = (line.match(/,/g) || []).length >= 2 && !/\d{2,}/.test(line);
    if (isFeatureLine) {
      result.features.push(...line.split(",").map(f => f.trim()).filter(f => f.length > 0));
      continue;
    }

    // Anything before the size block is the short description
    if (sizeLines.length === 0 && result.sizeBlock === "") {
      result.shortLines.push(line);
    } else {
      result.otherLines.push(line);
    }
  }

  result.sizeBlock = sizeLines.join("\n");
  return result;
}

export default function ProductDetail() {
  const [location] = useLocation();
  // Only extract slug when we're actually on a product page to avoid spurious queries during route transitions
  const slug = location.includes("/product/") ? location.split("/product/")[1] : "";
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<number>>(new Set());

  const { data: product, isLoading } = trpc.products.getBySlug.useQuery(
    { slug },
    { enabled: slug.length > 0 }
  );
  const { addItem } = useQuoteCart();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <LoadingSpinner />
            <p className="text-xs tracking-widest uppercase text-muted-foreground">Loading</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 container py-12">
          <Link href="/catalog">
            <span className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
              Back to Catalog
            </span>
          </Link>
          <p className="text-muted-foreground">Product not found</p>
        </div>
        <Footer />
      </div>
    );
  }

  const rawImages: string[] = product?.images || [];
  const images = rawImages.filter((_, idx) => !failedImages.has(idx));
  const parsed = parseProductDescription(product.description || "");
  // Use dedicated shortDesc field if available, otherwise fall back to parsed shortLines
  const shortDescLines: string[] = product.shortDesc
    ? product.shortDesc.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0 && !/^contact us$/i.test(l))
    : parsed.shortLines;

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      quantity,
      productName: product.name,
      productImage: images[0] || undefined,
      productSlug: product.slug,
    });
    setAdded(true);
    toast.success(`Added to quote cart`, { description: product.name });
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <div className="flex-1 container py-10">
        {/* Breadcrumb */}
        <Link href="/catalog">
          <span className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground mb-10 cursor-pointer transition-colors">
            <ChevronLeft className="w-3 h-3" />
            Back to Catalog
          </span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* ── Images ── */}
          <div>
            <div className="bg-card rounded-lg border border-border overflow-hidden mb-4 aspect-square">
              {images[selectedImageIndex] ? (
                <img
                  src={images[selectedImageIndex]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  onLoad={(e) => {
                    const img = e.target as HTMLImageElement;
                    if (img.naturalWidth === 0) {
                      setFailedImages(prev => { const n = new Set(prev); n.add(selectedImageIndex); return n; });
                      if (selectedImageIndex > 0) setSelectedImageIndex(0);
                    }
                  }}
                  onError={() => {
                    setFailedImages(prev => { const n = new Set(prev); n.add(selectedImageIndex); return n; });
                  }}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/20 gap-3">
                  <DiamondMark className="w-12 h-12" />
                  <p className="text-xs tracking-widest uppercase">Sakred</p>
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`aspect-square rounded-md border-2 overflow-hidden transition-all ${
                      selectedImageIndex === idx
                        ? "border-foreground"
                        : "border-border hover:border-foreground/40"
                    }`}
                  >
                    <img
                      src={img}
                      alt=""
                      className="w-full h-full object-cover"
                      onLoad={(e) => { const el = e.target as HTMLImageElement; if (el.naturalWidth === 0) setFailedImages(prev => { const n = new Set(prev); n.add(idx); return n; }); }}
                      onError={() => setFailedImages(prev => { const n = new Set(prev); n.add(idx); return n; })}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Details ── */}
          <div className="flex flex-col">
            <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">
              Sakred Collection
            </p>

            <h1 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">{product.name}</h1>

            {/* Price */}
            {product.price ? (
              <div className="mb-6">
                <p className="text-2xl font-semibold text-accent">{product.price}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Final pricing and shipping will be confirmed with your quote.
                </p>
              </div>
            ) : (
              <div className="mb-6 bg-card border border-border rounded-lg px-4 py-3">
                <p className="text-sm font-medium">Pricing available upon request</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Submit a quote to receive pricing, lead time, and shipping options.
                </p>
              </div>
            )}

            <div className="border-t border-border mb-6" />

            {/* ── Short Description ── */}
            {shortDescLines.length > 0 && (
              <div className="mb-6">
                <ul className="space-y-2">
                  {shortDescLines.map((line, i) => (
                    <li key={i} className="text-sm leading-relaxed text-foreground/80 flex gap-2.5">
                      <span className="text-accent mt-1.5 shrink-0">
                        <DiamondMark className="w-2 h-2" />
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ── Other narrative lines (craftsmanship notes etc.) ── */}
            {parsed.otherLines.length > 0 && (
              <div className="mb-6">
                <ul className="space-y-2">
                  {parsed.otherLines.map((line, i) => (
                    <li key={i} className="text-sm leading-relaxed text-foreground/80 flex gap-2.5">
                      <span className="text-accent mt-1.5 shrink-0">
                        <DiamondMark className="w-2 h-2" />
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ── Specifications (Size) ── */}
            {parsed.sizeBlock && (
              <div className="mb-6 border-t border-border pt-6">
                <h3 className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-3 font-semibold">
                  Specifications
                </h3>
                <div className="bg-card border border-border rounded-lg px-5 py-4">
                  <pre className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap font-sans">
                    {parsed.sizeBlock}
                  </pre>
                </div>
              </div>
            )}

            {/* ── Features / Care ── */}
            {parsed.features.length > 0 && (
              <div className="mb-6 border-t border-border pt-6">
                <h3 className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-3 font-semibold">
                  Features &amp; Care
                </h3>
                <ul className="space-y-1.5">
                  {parsed.features.map((f, i) => (
                    <li key={i} className="text-sm leading-relaxed text-foreground/80 flex gap-2.5">
                      <span className="text-accent mt-1.5 shrink-0">
                        <DiamondMark className="w-2 h-2" />
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ── Certificate & Warranty ── */}
            {(parsed.certificate || parsed.warranty) && (
              <div className="mb-6 border-t border-border pt-6">
                <h3 className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-3 font-semibold">
                  Quality &amp; Assurance
                </h3>
                <div className="space-y-2">
                  {parsed.certificate && (
                    <div className="flex gap-3 text-sm">
                      <span className="text-xs tracking-widest uppercase text-muted-foreground w-24 shrink-0 pt-0.5">Certificate</span>
                      <span className="text-foreground/80">{parsed.certificate}</span>
                    </div>
                  )}
                  {parsed.warranty && (
                    <div className="flex gap-3 text-sm">
                      <span className="text-xs tracking-widest uppercase text-muted-foreground w-24 shrink-0 pt-0.5">Warranty</span>
                      <span className="text-foreground/80">{parsed.warranty}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Disclaimer */}
            <div className="flex gap-2 bg-muted/40 border border-border rounded-lg px-4 py-3 mb-6">
              <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                All pricing, availability, lead times, and shipping costs will be provided following quote submission. Final pricing may vary based on quantity and destination.
              </p>
            </div>

            {/* ── Add to Quote ── */}
            <div className="border-t border-border pt-6 mt-auto">
              <div className="flex items-center gap-4 mb-5">
                <p className="text-xs tracking-widest uppercase text-muted-foreground">Quantity</p>
                <div className="flex items-center border border-border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-2 hover:bg-card transition-colors"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-3 py-2 hover:bg-card transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full tracking-widest uppercase text-xs py-6 transition-all"
                onClick={handleAddToCart}
                disabled={added}
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Added to Quote
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Add to Quote
                  </>
                )}
              </Button>

              <Link href="/quote-cart">
                <span className="block text-center mt-4 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer tracking-widest uppercase">
                  View Quote Cart
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
