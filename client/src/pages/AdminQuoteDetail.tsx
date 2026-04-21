import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { useEffect } from "react";

export default function AdminQuoteDetail() {
  const { user, loading } = useAuth();
  const [location] = useLocation();
  const uid = location.split("/").pop() || "";

  const { data: quote } = trpc.quotes.adminGetById.useQuery({ uid });

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) {
      window.location.href = "/";
    }
  }, [user, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return null;
  }

  if (!quote) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-12">
          <Link href="/admin/quotes">
            <a className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8">
              <ChevronLeft className="w-4 h-4" />
              Back to Quotes
            </a>
          </Link>
          <p className="text-muted-foreground">Quote not found</p>
        </div>
      </div>
    );
  }

  const createdDate = new Date(quote.createdAt).toLocaleDateString();

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-12">
        <Link href="/admin/quotes">
          <a className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8">
            <ChevronLeft className="w-4 h-4" />
            Back to Quotes
          </a>
        </Link>

        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-2">Quote Details</h1>
            <p className="text-muted-foreground">Quote ID: {quote.uid}</p>
          </div>

          {/* Client Info */}
          <div className="bg-card border border-border rounded-lg p-8 mb-8">
            <h2 className="text-2xl font-bold mb-6">Client Information</h2>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Name</p>
                <p className="text-lg font-semibold">{quote.clientName}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Email</p>
                <p className="text-lg font-semibold">{quote.clientEmail}</p>
              </div>
              {quote.clientPhone && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Phone</p>
                  <p className="text-lg font-semibold">{quote.clientPhone}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-1">Date</p>
                <p className="text-lg font-semibold">{createdDate}</p>
              </div>
            </div>

            {quote.notes && (
              <div className="mt-8 pt-8 border-t border-border">
                <p className="text-sm text-muted-foreground mb-2">Notes</p>
                <p className="text-muted-foreground">{quote.notes}</p>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="bg-card border border-border rounded-lg overflow-hidden mb-8">
            <div className="p-8 border-b border-border">
              <h2 className="text-2xl font-bold">Quote Items</h2>
            </div>

            <div className="divide-y divide-border">
              {quote.items?.map((item, idx) => {
                const snapshot = item.productSnapshot || {};
                return (
                  <div key={idx} className="p-8">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg mb-2">
                          {snapshot.name || "Unknown Product"}
                        </h3>
                        {snapshot.sku && (
                          <p className="text-sm text-muted-foreground mb-1">
                            SKU: {snapshot.sku}
                          </p>
                        )}
                        {snapshot.price && (
                          <p className="text-sm text-muted-foreground">
                            Price: {snapshot.price}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">{item.quantity}</p>
                        <p className="text-sm text-muted-foreground">Quantity</p>
                      </div>
                    </div>

                    {snapshot.images && Array.isArray(snapshot.images) && snapshot.images[0] && (
                      <img
                        src={snapshot.images[0]}
                        alt={snapshot.name}
                        className="w-full max-w-xs rounded-lg border border-border"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-8 bg-muted/30 border-t border-border">
              <p className="text-sm text-muted-foreground">
                Total Items: {quote.items?.reduce((sum, item) => sum + item.quantity, 0)}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => {
                const url = `${window.location.origin}/quote/${quote.uid}`;
                navigator.clipboard.writeText(url);
                alert("Quote link copied to clipboard");
              }}
            >
              Copy Quote Link
            </Button>
            <Link href={`/quote/${quote.uid}`}>
              <a>
                <Button variant="outline">View Public Quote</Button>
              </a>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
