import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ChevronLeft, Plus, Minus, ShoppingCart, Check, Info } from "lucide-react";
import { useQuoteCart } from "@/hooks/useQuoteCart";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

/**
 * Parses a raw description string into structured sections.
 * Ferly descriptions often contain dimension info, care instructions, and features
 * all run together in one paragraph. This splits them into readable chunks.
 */
function parseDescription(raw: string): { dimensions?: string; features: string[]; care: string[]; notes: string[] } {
  if (!raw) return { features: [], care: [], notes: [] };

  // Decode HTML entities
  const decoded = raw
    .replace(/&#8221;/g, '"')
    .replace(/&#8220;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .trim();

  // Split on common sentence boundaries that Ferly uses
  const sentences = decoded
    .split(/(?<=[a-z0-9"')])(?=[A-Z])/)
    .flatMap(s => s.split(/\s{2,}/))
    .map(s => s.trim())
    .filter(s => s.length > 3);

  let dimensions: string | undefined;
  const features: string[] = [];
  const care: string[] = [];
  const notes: string[] = [];

  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    // Dimension lines
    if (/^size:|^\d+[\d\s"'×xX\/\-\.]+[HWDhwd]|cm$|inch|diam\.|diameter/.test(sentence)) {
      dimensions = sentence;
    } else if (/wipe|clean|dry cloth|sunlight|heat|moisture|protect|avoid|care/.test(lower)) {
      care.push(sentence);
    } else if (/safety|standard|industry|mandatory|regulation/.test(lower)) {
      notes.push(sentence);
    } else if (sentence.length > 10) {
      features.push(sentence);
    }
  }

  return { dimensions, features, care, notes };
}

export default function ProductDetail() {
  const [location] = useLocation();
  const slug = location.split("/product/")[1] || location.split("/").pop() || "";
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [added, setAdded] = useState(false);

  const { data: product, isLoading } = trpc.products.getBySlug.useQuery({ slug });
  const { addItem } = useQuoteCart();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-4xl mb-4 animate-pulse">✦</div>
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

  const images: string[] = product.images || [];
  const parsed = parseDescription(product.description || "");

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      quantity,
      productName: product.name,
      productImage: images[0] || undefined,
      productSlug: product.slug,
    });
    setAdded(true);
    toast.success(`Added to quote cart`, {
      description: product.name,
    });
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
          {/* Images */}
          <div>
            <div className="bg-card rounded-lg border border-border overflow-hidden mb-4 aspect-square">
              {images[selectedImageIndex] ? (
                <img
                  src={images[selectedImageIndex]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/20 gap-3">
                  <div className="text-6xl">✦</div>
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
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col">
            {/* Category */}
            <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">
              Sakred Collection
            </p>

            <h1 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">{product.name}</h1>

            {product.sku && (
              <p className="text-xs text-muted-foreground/60 tracking-widest uppercase mb-6">
                SKU: {product.sku}
              </p>
            )}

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

            {/* Divider */}
            <div className="border-t border-border mb-6" />

            {/* Structured description */}
            <div className="space-y-5 mb-6">
              {/* Dimensions — from parsed or product.dimensions field */}
              {(product.dimensions || parsed.dimensions) && (
                <div>
                  <h3 className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-2 font-semibold">Dimensions</h3>
                  <p className="text-sm leading-relaxed text-foreground/90">
                    {product.dimensions || parsed.dimensions}
                  </p>
                </div>
              )}

              {/* Features / description */}
              {parsed.features.length > 0 && (
                <div>
                  <h3 className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-2 font-semibold">About This Piece</h3>
                  <ul className="space-y-1.5">
                    {parsed.features.map((f, i) => (
                      <li key={i} className="text-sm leading-relaxed text-foreground/80 flex gap-2">
                        <span className="text-accent mt-1 shrink-0">·</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Care instructions */}
              {parsed.care.length > 0 && (
                <div>
                  <h3 className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-2 font-semibold">Care</h3>
                  <ul className="space-y-1.5">
                    {parsed.care.map((c, i) => (
                      <li key={i} className="text-sm leading-relaxed text-foreground/80 flex gap-2">
                        <span className="text-accent mt-1 shrink-0">·</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Disclaimer */}
            <div className="flex gap-2 bg-muted/40 border border-border rounded-lg px-4 py-3 mb-6">
              <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                All pricing, availability, lead times, and shipping costs will be provided following quote submission. Final pricing may vary based on quantity and destination.
              </p>
            </div>

            {/* Add to Quote */}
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
                  View Quote Cart →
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
