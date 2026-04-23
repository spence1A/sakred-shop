import { useQuoteCart } from "@/hooks/useQuoteCart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "wouter";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Trash2, Plus, Minus, ArrowRight, ArrowLeft, Clock, Ship, Palette, Layers } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

function DiamondMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" />
    </svg>
  );
}

export default function QuoteCart() {
  const { items, removeItem, updateQuantity, clear } = useQuoteCart();
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitQuote = trpc.quotes.submit.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      toast.error("Please add items to your quote");
      return;
    }

    if (!clientName || !clientEmail) {
      toast.error("Please fill in your name and email");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitQuote.mutateAsync({
        clientName,
        clientEmail,
        clientPhone: clientPhone || undefined,
        notes: notes || undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });

      toast.success("Quote submitted successfully!");
      clear();
      setClientName("");
      setClientEmail("");
      setClientPhone("");
      setNotes("");

      window.location.href = `/quote/${result.uid}`;
    } catch (error) {
      toast.error("Failed to submit quote. Please try again.");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      {/* Page header */}
      <div className="border-b border-border">
        <div className="container py-10">
          <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-2">Quote Request</p>
          <h1 className="text-3xl md:text-4xl font-bold">Your Quote Cart</h1>
        </div>
      </div>

      <div className="flex-1 container py-10">
        {items.length === 0 ? (
          <div className="text-center py-24">
            <div className="flex justify-center mb-6 text-muted-foreground/20">
              <DiamondMark className="w-12 h-12" />
            </div>
            <h2 className="text-2xl font-bold mb-4">Your cart is empty</h2>
            <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
              Browse our catalog and add items to your quote request.
            </p>
            <Link href="/catalog">
              <Button size="lg" className="tracking-widest uppercase text-xs px-10">
                Browse Catalog
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Items list */}
            <div className="lg:col-span-2 space-y-4">
              <p className="text-xs tracking-widest uppercase text-muted-foreground mb-6">
                {items.length} item{items.length !== 1 ? "s" : ""} in your quote
              </p>

              {items.map((item) => (
                <div
                  key={item.productId}
                  className="bg-card border border-border rounded-lg overflow-hidden flex gap-0"
                >
                  {/* Product image — large, premium */}
                  <div className="w-36 h-36 sm:w-44 sm:h-44 shrink-0 bg-muted/30 overflow-hidden">
                    {item.productImage ? (
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground/20">
                        <DiamondMark className="w-8 h-8" />
                      </div>
                    )}
                  </div>

                  {/* Product info */}
                  <div className="flex flex-1 items-start gap-4 p-5">
                    <div className="flex-1 min-w-0">
                      {item.productSlug ? (
                        <Link href={`/product/${item.productSlug}`}>
                          <span className="font-semibold text-base leading-snug hover:text-accent transition-colors cursor-pointer line-clamp-2">
                            {item.productName}
                          </span>
                        </Link>
                      ) : (
                        <h3 className="font-semibold text-base leading-snug line-clamp-2">{item.productName}</h3>
                      )}
                      <p className="text-xs text-muted-foreground mt-2 tracking-widest uppercase">Pricing upon quote</p>
                    </div>

                    <div className="flex flex-col items-end gap-3 shrink-0">
                      {/* Quantity stepper */}
                      <div className="flex items-center border border-border rounded-lg overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="px-3 py-2 hover:bg-background transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="px-3 py-2 hover:bg-background transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.productId)}
                        className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* What to Expect informational panel */}
              <div className="mt-8 border border-border/60 rounded-lg overflow-hidden">
                <div className="bg-muted/20 border-b border-border/60 px-6 py-4">
                  <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground">Before You Submit</p>
                  <h3 className="text-base font-semibold mt-1">What to Expect</h3>
                </div>

                <div className="divide-y divide-border/40">
                  {/* Lead time */}
                  <div className="flex gap-4 px-6 py-5">
                    <div className="shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">45+ Day Manufacturing Lead Time</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Every piece in our collection is built to order. Please allow a minimum of 45 days for manufacturing before your order ships — and often longer for larger or more complex configurations. We'll confirm the estimated timeline in your custom quote.
                      </p>
                    </div>
                  </div>

                  {/* Overseas manufacturing */}
                  <div className="flex gap-4 px-6 py-5">
                    <div className="shrink-0 mt-0.5">
                      <Ship className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Custom Built & Shipped from Overseas</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        All pieces are handcrafted overseas and shipped directly to your destination. Your quote will include a full breakdown of shipping costs, estimated transit times, and delivery options to your location — so there are no surprises.
                      </p>
                    </div>
                  </div>

                  {/* Customization */}
                  <div className="flex gap-4 px-6 py-5">
                    <div className="shrink-0 mt-0.5">
                      <Palette className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Full Material Customization</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Your quote will include the available options for each piece — wood species and stains, fabric selections, leather grades, stone finishes, and hardware. Sakred will present the full palette of available materials so you can tailor every detail to your project before anything goes into production.
                      </p>
                    </div>
                  </div>

                  {/* Coordination */}
                  <div className="flex gap-4 px-6 py-5">
                    <div className="shrink-0 mt-0.5">
                      <Layers className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Coordinated Collections</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        When multiple pieces in your quote share a category — a dining table and dining chairs, for example — we can coordinate them to use the same woods, fabrics, and finishes, creating a cohesive, intentional look across your entire space wherever the manufacturer's range allows.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Link href="/catalog">
                  <span className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                    <ArrowLeft className="w-3 h-3" />
                    Continue browsing
                  </span>
                </Link>
              </div>
            </div>

            {/* Submission form */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-lg p-8 sticky top-24">
                <h2 className="text-xl font-bold mb-2">Your Information</h2>
                <p className="text-xs text-muted-foreground mb-6">
                  We'll send pricing and shipping details to your email.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs tracking-widest uppercase text-muted-foreground mb-2">
                      Name <span className="text-accent">*</span>
                    </label>
                    <Input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Your full name"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs tracking-widest uppercase text-muted-foreground mb-2">
                      Email <span className="text-accent">*</span>
                    </label>
                    <Input
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs tracking-widest uppercase text-muted-foreground mb-2">
                      Phone
                    </label>
                    <Input
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>

                  <div>
                    <label className="block text-xs tracking-widest uppercase text-muted-foreground mb-2">
                      Notes
                    </label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Special requests, dimensions, finishes, delivery address..."
                      rows={4}
                    />
                  </div>

                  <div className="pt-4 border-t border-border">
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full tracking-widest uppercase text-xs py-6"
                      disabled={isSubmitting || items.length === 0}
                    >
                      {isSubmitting ? "Submitting..." : "Submit Quote Request"}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center mt-3 leading-relaxed">
                      We'll review your request and respond with pricing and shipping options.
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
