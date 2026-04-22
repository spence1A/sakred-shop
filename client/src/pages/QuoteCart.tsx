import { useQuoteCart } from "@/hooks/useQuoteCart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "wouter";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Trash2, Plus, Minus, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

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
            <div className="text-5xl mb-6">✦</div>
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
                  className="bg-card border border-border rounded-lg p-6 flex items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm leading-snug truncate">{item.productName}</h3>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {/* Quantity stepper */}
                    <div className="flex items-center border border-border rounded-lg overflow-hidden">
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="px-2.5 py-2 hover:bg-background transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="px-2.5 py-2 hover:bg-background transition-colors"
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
              ))}

              <div className="pt-4">
                <Link href="/catalog">
                  <span className="text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                    ← Continue browsing
                  </span>
                </Link>
              </div>
            </div>

            {/* Submission form */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-lg p-8 sticky top-24">
                <h2 className="text-xl font-bold mb-6">Your Information</h2>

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
                      placeholder="Special requests, dimensions, finishes..."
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
                    <p className="text-xs text-muted-foreground text-center mt-3">
                      We'll review your request and be in touch shortly.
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
