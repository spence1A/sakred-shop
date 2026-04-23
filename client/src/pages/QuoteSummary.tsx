import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Copy, Download, Check, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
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

export default function QuoteSummary() {
  const [location] = useLocation();
  const uid = location.split("/quote/")[1] || location.split("/").pop() || "";
  const [copied, setCopied] = useState(false);

  const { data: quote, isLoading } = trpc.quotes.getByUid.useQuery({ uid });

  const copyLink = () => {
    const url = `${window.location.origin}/quote/${uid}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Quote link copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadPDF = () => {
    // Open the server-side PDF generation endpoint in a new tab
    window.open(`/api/quote/${uid}/pdf`, "_blank");
  };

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

  if (!quote) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 container py-12">
          <p className="text-muted-foreground">Quote not found</p>
        </div>
        <Footer />
      </div>
    );
  }

  const createdDate = new Date(quote.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const totalItems = quote.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <div className="flex-1 container py-12">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex justify-center mb-5 text-accent/60">
              <DiamondMark className="w-6 h-6" />
            </div>
            <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-3">Sakred</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Quote Request</h1>
            <p className="text-sm text-muted-foreground font-mono">#{quote.uid}</p>
          </div>

          {/* Client + Date */}
          <div className="bg-card border border-border rounded-lg p-8 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Client</p>
                <p className="font-semibold text-lg">{quote.clientName}</p>
                <p className="text-sm text-muted-foreground">{quote.clientEmail}</p>
                {quote.clientPhone && (
                  <p className="text-sm text-muted-foreground">{quote.clientPhone}</p>
                )}
              </div>
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Submitted</p>
                <p className="font-semibold">{createdDate}</p>
                <p className="text-sm text-muted-foreground capitalize mt-1">
                  Status:{" "}
                  <span className={`font-medium ${
                    quote.status === "pending" ? "text-amber-500" :
                    quote.status === "quoted" ? "text-blue-500" :
                    quote.status === "completed" ? "text-green-500" :
                    "text-muted-foreground"
                  }`}>
                    {quote.status}
                  </span>
                </p>
              </div>
            </div>

            {quote.notes && (
              <div className="border-t border-border mt-6 pt-6">
                <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Notes</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{quote.notes}</p>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="bg-card border border-border rounded-lg overflow-hidden mb-6">
            <div className="px-8 py-6 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-bold">Requested Items</h2>
              <span className="text-xs tracking-widest uppercase text-muted-foreground">
                {totalItems} unit{totalItems !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="divide-y divide-border">
              {quote.items?.map((item, idx) => {
                const snapshot = item.productSnapshot || {};
                const images: string[] = snapshot.images || [];
                return (
                  <div key={idx} className="px-8 py-6 flex items-start gap-6">
                    {/* Product image */}
                    <div className="w-16 h-16 rounded-md border border-border overflow-hidden shrink-0 bg-background">
                      {images[0] ? (
                        <img
                          src={images[0]}
                          alt={snapshot.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground/20">
                          <DiamondMark className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm leading-snug mb-1">
                        {snapshot.name || "Unknown Product"}
                      </h3>
                      {snapshot.sku && (
                        <p className="text-xs text-muted-foreground/60 tracking-wide">
                          SKU: {snapshot.sku}
                        </p>
                      )}
                      {snapshot.price && (
                        <p className="text-xs text-accent mt-1">{snapshot.price}</p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs tracking-widest uppercase text-muted-foreground">Qty</p>
                      <p className="text-lg font-bold">{item.quantity}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-8 py-4 bg-muted/20 border-t border-border">
              <p className="text-xs text-muted-foreground tracking-widest uppercase">
                {quote.items?.length} product type{(quote.items?.length ?? 0) !== 1 ? "s" : ""} · {totalItems} total unit{totalItems !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {/* Share link */}
          <div className="bg-card border border-border rounded-lg p-8 mb-8">
            <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Share This Quote</p>
            <p className="text-sm text-muted-foreground mb-4">
              Send this link to your manufacturer or team to share the full quote details.
            </p>
            <div className="bg-background border border-border rounded-lg px-4 py-3 font-mono text-xs break-all text-muted-foreground mb-4">
              {typeof window !== "undefined" ? window.location.origin : ""}/quote/{uid}
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={copyLink}
                className="tracking-widest uppercase text-xs"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 mr-2" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 mr-2" />
                    Copy Link
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={downloadPDF}
                className="tracking-widest uppercase text-xs"
              >
                <Download className="w-3 h-3 mr-2" />
                Download PDF
              </Button>
            </div>
          </div>

          {/* Continue */}
          <div className="text-center">
            <Link href="/catalog">
              <span className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                <ArrowLeft className="w-3 h-3" />
                Continue Browsing
              </span>
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
