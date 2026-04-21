import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useEffect } from "react";

export default function AdminQuotes() {
  const { user, loading } = useAuth();

  const { data: quotes } = trpc.quotes.adminList.useQuery({ limit: 100 });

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

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-12">
        <div className="flex items-center justify-between mb-12">
          <h1 className="text-4xl font-bold">Quote Requests</h1>
          <Link href="/">
            <a>
              <Button variant="outline">Back to Home</Button>
            </a>
          </Link>
        </div>

        {quotes && quotes.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-12 text-center">
            <p className="text-muted-foreground">No quote requests yet</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-6 py-4 text-left text-sm font-semibold">Quote ID</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Client Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {quotes?.map((quote) => {
                    const date = new Date(quote.createdAt).toLocaleDateString();
                    return (
                      <tr key={quote.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4 text-sm font-mono">{quote.uid}</td>
                        <td className="px-6 py-4 text-sm">{quote.clientName}</td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">
                          {quote.clientEmail}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-medium capitalize">
                            {quote.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">{date}</td>
                        <td className="px-6 py-4 text-sm">
                          <Link href={`/admin/quotes/${quote.uid}`}>
                            <a>
                              <Button variant="outline" size="sm">
                                View
                              </Button>
                            </a>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
