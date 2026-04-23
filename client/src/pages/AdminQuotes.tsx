import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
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
import { Link } from "wouter";
import { useEffect } from "react";
import { Trash2 } from "lucide-react";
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

export default function AdminQuotes() {
  const { user, loading } = useAuth();
  const utils = trpc.useUtils();
  const { data: quotes } = trpc.quotes.adminList.useQuery({ limit: 100 });

  const deleteQuote = trpc.quotes.adminDelete.useMutation({
    onMutate: async ({ uid }) => {
      await utils.quotes.adminList.cancel();
      const prev = utils.quotes.adminList.getData({ limit: 100 });
      if (prev) {
        utils.quotes.adminList.setData(
          { limit: 100 },
          prev.filter((q) => q.uid !== uid)
        );
      }
      return { prev };
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) {
        utils.quotes.adminList.setData({ limit: 100 }, context.prev);
      }
      toast.error("Failed to delete quote");
    },
    onSuccess: () => {
      toast.success("Quote deleted");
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

  const statusColor = (status: string) => {
    switch (status) {
      case "pending":  return "text-amber-500 bg-amber-500/10";
      case "quoted":   return "text-blue-500 bg-blue-500/10";
      case "accepted": return "text-green-500 bg-green-500/10";
      case "declined": return "text-red-500 bg-red-500/10";
      default: return "text-muted-foreground bg-muted";
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <div className="border-b border-border">
        <div className="container py-10">
          <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-2">Admin</p>
          <h1 className="text-3xl md:text-4xl font-bold">Quote Requests</h1>
        </div>
      </div>

      <div className="flex-1 container py-10">
        {!quotes || quotes.length === 0 ? (
          <div className="text-center py-24">
            <div className="flex justify-center mb-4 text-muted-foreground/20">
              <DiamondMark className="w-10 h-10" />
            </div>
            <p className="text-sm tracking-widest uppercase text-muted-foreground">No quote requests yet</p>
          </div>
        ) : (
          <>
            <p className="text-xs tracking-widest uppercase text-muted-foreground mb-6">
              {quotes.length} request{quotes.length !== 1 ? "s" : ""}
            </p>
            <div className="bg-card border border-border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="px-6 py-4 text-left text-xs tracking-widest uppercase text-muted-foreground font-medium">Quote ID</th>
                      <th className="px-6 py-4 text-left text-xs tracking-widest uppercase text-muted-foreground font-medium">Client</th>
                      <th className="px-6 py-4 text-left text-xs tracking-widest uppercase text-muted-foreground font-medium hidden md:table-cell">Email</th>
                      <th className="px-6 py-4 text-left text-xs tracking-widest uppercase text-muted-foreground font-medium">Status</th>
                      <th className="px-6 py-4 text-left text-xs tracking-widest uppercase text-muted-foreground font-medium hidden sm:table-cell">Date</th>
                      <th className="px-6 py-4 text-left text-xs tracking-widest uppercase text-muted-foreground font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {quotes.map((quote) => {
                      const date = new Date(quote.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      });
                      return (
                        <tr key={quote.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-6 py-4 text-xs font-mono text-muted-foreground">
                            {quote.uid.slice(0, 8)}&hellip;
                          </td>
                          <td className="px-6 py-4 text-sm font-medium">{quote.clientName}</td>
                          <td className="px-6 py-4 text-sm text-muted-foreground hidden md:table-cell">
                            {quote.clientEmail}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${statusColor(quote.status)}`}>
                              {quote.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-muted-foreground hidden sm:table-cell">{date}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Link href={`/admin/quotes/${quote.uid}`}>
                                <Button variant="outline" size="sm" className="text-xs tracking-widest uppercase">
                                  View
                                </Button>
                              </Link>

                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-500 hover:text-red-400 hover:bg-red-500/10 px-2"
                                    disabled={deleteQuote.isPending}
                                    title="Delete quote"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete this quote?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently remove the quote from{" "}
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
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      <Footer />
    </div>
  );
}
