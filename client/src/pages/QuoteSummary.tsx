import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";

export default function QuoteSummary() {
  const [location] = useLocation();
  const uid = location.split("/").pop() || "";

  const { data: quote, isLoading } = trpc.quotes.getByUid.useQuery({ uid });

  const copyLink = () => {
    const url = `${window.location.origin}/quote/${uid}`;
    navigator.clipboard.writeText(url);
    toast.success("Quote link copied to clipboard");
  };

  const downloadPDF = () => {
    // TODO: Implement PDF generation
    toast.info("PDF download coming soon");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading quote...</p>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-12">
          <p className="text-muted-foreground">Quote not found</p>
        </div>
      </div>
    );
  }

  const createdDate = new Date(quote.createdAt).toLocaleDateString();

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-12">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-2">Quote Summary</h1>
            <p className="text-muted-foreground">Quote ID: {quote.uid}</p>
          </div>

          {/* Quote Details */}
          <div className="bg-card border border-border rounded-lg p-8 mb-8">
            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">CLIENT</h3>
                <p className="text-lg font-semibold">{quote.clientName}</p>
                <p className="text-sm text-muted-foreground">{quote.clientEmail}</p>
                {quote.clientPhone && (
                  <p className="text-sm text-muted-foreground">{quote.clientPhone}</p>
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">QUOTE DATE</h3>
                <p className="text-lg font-semibold">{createdDate}</p>
                <p className="text-sm text-muted-foreground capitalize">
                  Status: {quote.status}
                </p>
              </div>
            </div>

            {quote.notes && (
              <div className="border-t border-border pt-8">
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">NOTES</h3>
                <p className="text-muted-foreground">{quote.notes}</p>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="bg-card border border-border rounded-lg overflow-hidden mb-8">
            <div className="p-8 border-b border-border">
              <h2 className="text-2xl font-bold">Items</h2>
            </div>

            <div className="divide-y divide-border">
              {quote.items?.map((item, idx) => {
                const snapshot = item.productSnapshot || {};
                return (
                  <div key={idx} className="p-8 flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2">{snapshot.name || "Unknown Product"}</h3>
                      {snapshot.sku && (
                        <p className="text-sm text-muted-foreground mb-1">SKU: {snapshot.sku}</p>
                      )}
                      {snapshot.price && (
                        <p className="text-sm text-muted-foreground">{snapshot.price}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold">Qty: {item.quantity}</p>
                    </div>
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
          <div className="flex gap-4 justify-center">
            <Button
              variant="outline"
              onClick={copyLink}
              className="flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copy Link
            </Button>
            <Button
              variant="outline"
              onClick={downloadPDF}
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </Button>
          </div>

          {/* Share Info */}
          <div className="mt-12 p-8 bg-card border border-border rounded-lg text-center">
            <h3 className="font-semibold mb-2">Share This Quote</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Share the link below with your team or manufacturer
            </p>
            <div className="bg-background rounded p-4 font-mono text-sm break-all">
              {window.location.origin}/quote/{uid}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
