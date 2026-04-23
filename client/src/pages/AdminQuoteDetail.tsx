import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, Link, useLocation as useNav } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ChevronLeft, Copy, ExternalLink, Download, Trash2 } from "lucide-react";
import { useEffect } from "react";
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

const STATUS_OPTIONS = [
  { value: "pending",  label: "Pending",  color: "text-amber-500 bg-amber-500/10" },
  { value: "quoted",   label: "Quoted",   color: "text-blue-500 bg-blue-500/10" },
  { value: "accepted", label: "Accepted", color: "text-green-500 bg-green-500/10" },
  { value: "declined", label: "Declined", color: "text-red-500 bg-red-500/10" },
] as const;

type QuoteStatus = typeof STATUS_OPTIONS[number]["value"];

function statusColor(status: string) {
  return STATUS_OPTIONS.find(s => s.value === status)?.color ?? "text-muted-foreground bg-muted";
}

export default function AdminQuoteDetail() {
  const { user, loading } = useAuth();
  const [location] = useLocation();
  const uid = location.split("/admin/quotes/")[1] || location.split("/").pop() || "";

  const utils = trpc.useUtils();
  const [, navigate] = useNav();
  const { data: quote } = trpc.quotes.adminGetById.useQuery({ uid });

  const deleteQuote = trpc.quotes.adminDelete.useMutation({
    onSuccess: () => {
      toast.success("Quote deleted");
      utils.quotes.adminList.invalidate();
      navigate("/admin/quotes");
    },
    onError: () => toast.error("Failed to delete quote"),
  });

  const updateStatus = trpc.quotes.adminUpdateStatus.useMutation({
    onMutate: async ({ status }) => {
      // Optimistic update
      await utils.quotes.adminGetById.cancel({ uid });
      const prev = utils.quotes.adminGetById.getData({ uid });
      if (prev) {
        utils.quotes.adminGetById.setData({ uid }, { ...prev, status });
      }
      return { prev };
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) {
        utils.quotes.adminGetById.setData({ uid }, context.prev);
      }
      toast.error("Failed to update status");
    },
    onSuccess: (_data, { status }) => {
      const label = STATUS_OPTIONS.find(s => s.value === status)?.label ?? status;
      toast.success(`Status updated to ${label}`);
      utils.quotes.adminList.invalidate();
    },
  });

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) {
      window.location.href = "/";
    }
  }, [user, loading]);

  if (loading) {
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

  if (!user || user.role !== "admin") return null;

  if (!quote) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 container py-12">
          <Link href="/admin/quotes">
            <span className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground mb-8 cursor-pointer">
              <ChevronLeft className="w-3 h-3" />
              Back to Quotes
            </span>
          </Link>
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

  const copyLink = () => {
    const url = `${window.location.origin}/quote/${quote.uid}`;
    navigator.clipboard.writeText(url);
    toast.success("Quote link copied to clipboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <div className="border-b border-border">
        <div className="container py-10">
          <Link href="/admin/quotes">
            <span className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground mb-4 cursor-pointer transition-colors">
              <ChevronLeft className="w-3 h-3" />
              All Quotes
            </span>
          </Link>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-2">Admin · Quote Detail</p>
              <h1 className="text-3xl md:text-4xl font-bold">{quote.clientName}</h1>
            </div>

            {/* Status selector */}
            <div className="flex flex-col items-end gap-2 shrink-0">
              <p className="text-xs tracking-widest uppercase text-muted-foreground">Status</p>
              <Select
                value={quote.status}
                onValueChange={(val) =>
                  updateStatus.mutate({ uid: quote.uid, status: val as QuoteStatus })
                }
                disabled={updateStatus.isPending}
              >
                <SelectTrigger
                  className={`w-36 text-xs font-medium capitalize border-0 rounded-full px-4 py-1.5 h-auto ${statusColor(quote.status)}`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <span className={`font-medium ${opt.color.split(" ")[0]}`}>{opt.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 container py-10">
        <div className="max-w-3xl mx-auto">
          {/* Client Info */}
          <div className="bg-card border border-border rounded-lg p-8 mb-6">
            <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-5">Client Information</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Name</p>
                <p className="font-semibold">{quote.clientName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Email</p>
                <p className="font-semibold">{quote.clientEmail}</p>
              </div>
              {quote.clientPhone && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Phone</p>
                  <p className="font-semibold">{quote.clientPhone}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground mb-1">Submitted</p>
                <p className="font-semibold">{createdDate}</p>
              </div>
            </div>

            {quote.notes && (
              <div className="mt-6 pt-6 border-t border-border">
                <p className="text-xs text-muted-foreground mb-2">Notes</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{quote.notes}</p>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="bg-card border border-border rounded-lg overflow-hidden mb-6">
            <div className="px-8 py-6 border-b border-border flex items-center justify-between">
              <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Requested Items</p>
              <span className="text-xs text-muted-foreground">
                {totalItems} unit{totalItems !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="divide-y divide-border">
              {quote.items?.map((item, idx) => {
                const snapshot = item.productSnapshot || {};
                const images: string[] = snapshot.images || [];
                return (
                  <div key={idx} className="px-8 py-6 flex items-start gap-6">
                    <div className="w-20 h-20 rounded-md border border-border overflow-hidden shrink-0 bg-background">
                      {images[0] ? (
                        <img src={images[0]} alt={snapshot.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground/20">
                          <DiamondMark className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm mb-1">{snapshot.name || "Unknown Product"}</h3>
                      {snapshot.sku && (
                        <p className="text-xs text-muted-foreground/60 tracking-wide mb-1">SKU: {snapshot.sku}</p>
                      )}
                      {snapshot.price && (
                        <p className="text-xs text-accent">{snapshot.price}</p>
                      )}
                      {snapshot.dimensions && (
                        <p className="text-xs text-muted-foreground mt-1">{snapshot.dimensions}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs tracking-widest uppercase text-muted-foreground">Qty</p>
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

          {/* Quote ID */}
          <div className="bg-card border border-border rounded-lg p-6 mb-6">
            <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Quote Reference</p>
            <p className="font-mono text-sm text-muted-foreground">{quote.uid}</p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={copyLink}
              className="tracking-widest uppercase text-xs"
            >
              <Copy className="w-3 h-3 mr-2" />
              Copy Quote Link
            </Button>
            <Link href={`/quote/${quote.uid}`}>
              <Button variant="outline" className="tracking-widest uppercase text-xs">
                <ExternalLink className="w-3 h-3 mr-2" />
                View Public Quote
              </Button>
            </Link>
            <a href={`/api/quote/${quote.uid}/pdf`} target="_blank" rel="noopener noreferrer">
              <Button variant="default" className="tracking-widest uppercase text-xs">
                <Download className="w-3 h-3 mr-2" />
                Download PDF
              </Button>
            </a>

            {/* Delete */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  className="tracking-widest uppercase text-xs text-red-500 border-red-500/30 hover:bg-red-500/10 hover:text-red-400 ml-auto"
                  disabled={deleteQuote.isPending}
                >
                  <Trash2 className="w-3 h-3 mr-2" />
                  Delete Quote
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this quote?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove the quote request from{" "}
                    <span className="font-semibold text-foreground">{quote.clientName}</span>{" "}
                    and all its line items. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700 text-white"
                    onClick={() => deleteQuote.mutate({ uid: quote.uid })}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
