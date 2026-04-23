import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { ArrowLeft } from "lucide-react";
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
  const { data: quote, isLoading } = trpc.quotes.getByUid.useQuery({ uid });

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
          {/* Date header only */}
          <div className="mb-8">
            <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Date Submitted</p>
            <p className="text-2xl font-bold">{createdDate}</p>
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
                  <div key={idx} className="px-8 py-8 flex items-start gap-8">
                    {/* Product image — larger for premium feel */}
                    <div className="w-40 h-40 rounded-lg border border-border overflow-hidden shrink-0 bg-background">
                      {images[0] ? (
                        <img
                          src={images[0]}
                          alt={snapshot.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground/20">
                          <DiamondMark className="w-8 h-8" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 py-2">
                      <h3 className="font-semibold text-base leading-snug mb-2">
                        {snapshot.name || "Unknown Product"}
                      </h3>
                      <p className="text-xs text-muted-foreground tracking-widest uppercase">Pricing available upon request</p>
                    </div>

                    <div className="text-right shrink-0 py-2">
                      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-1">Qty</p>
                      <p className="text-2xl font-bold">{item.quantity}</p>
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
