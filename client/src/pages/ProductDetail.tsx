import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ChevronLeft, Plus, Minus, ShoppingCart } from "lucide-react";
import { useQuoteCart } from "@/hooks/useQuoteCart";
import { toast } from "sonner";

export default function ProductDetail() {
  const [location] = useLocation();
  const slug = location.split("/").pop() || "";
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const { data: product, isLoading } = trpc.products.getBySlug.useQuery({ slug });
  const { addItem } = useQuoteCart();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-12">
          <Link href="/catalog">
            <a className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8">
              <ChevronLeft className="w-4 h-4" />
              Back to Catalog
            </a>
          </Link>
          <p className="text-muted-foreground">Product not found</p>
        </div>
      </div>
    );
  }

  const images = product.images || [];
  const additionalInfo = product.additionalInfo || {};

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      quantity,
      productName: product.name,
    });
    toast.success(`Added ${quantity} item(s) to quote cart`);
    setQuantity(1);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        <Link href="/catalog">
          <a className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8">
            <ChevronLeft className="w-4 h-4" />
            Back to Catalog
          </a>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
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
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No image
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`aspect-square rounded-lg border-2 overflow-hidden transition-all ${
                      selectedImageIndex === idx
                        ? "border-accent"
                        : "border-border hover:border-accent/50"
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            <h1 className="text-4xl font-bold mb-4">{product.name}</h1>

            {product.sku && (
              <p className="text-sm text-muted-foreground mb-6">SKU: {product.sku}</p>
            )}

            {product.price && (
              <p className="text-2xl font-semibold text-accent mb-8">{product.price}</p>
            )}

            {product.dimensions && (
              <div className="mb-8">
                <h3 className="font-semibold mb-2">Dimensions</h3>
                <p className="text-muted-foreground">{product.dimensions}</p>
              </div>
            )}

            {product.description && (
              <div className="mb-8">
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground leading-relaxed">{product.description}</p>
              </div>
            )}

            {Object.keys(additionalInfo).length > 0 && (
              <div className="mb-8">
                <h3 className="font-semibold mb-4">Details</h3>
                <div className="space-y-2">
                  {Object.entries(additionalInfo).map(([key, value]) => (
                    <div key={key} className="flex justify-between text-sm">
                      <span className="text-muted-foreground capitalize">{key}:</span>
                      <span className="font-medium">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add to Cart */}
            <div className="border-t border-border pt-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center border border-border rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-2 hover:bg-card transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-12 text-center bg-transparent border-0 outline-none"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-2 hover:bg-card transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full bg-accent hover:bg-accent/90 flex items-center justify-center gap-2"
                onClick={handleAddToCart}
              >
                <ShoppingCart className="w-5 h-5" />
                Add to Quote
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
