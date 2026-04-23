import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { ReactNode } from "react";

function DiamondMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L22 12L12 22L2 12L12 2Z" />
    </svg>
  );
}

function LoadingSpinner() {
  return (
    <div className="w-6 h-6 border-2 border-border border-t-foreground rounded-full animate-spin" />
  );
}

interface AdminLoginGateProps {
  children: ReactNode;
}

/**
 * Wraps any admin page. Shows:
 *  - A spinner while auth is resolving
 *  - A branded login screen if the user is not authenticated
 *  - An "access denied" screen if the user is authenticated but not an admin
 *  - The children if the user is an authenticated admin
 */
export default function AdminLoginGate({ children }: AdminLoginGateProps) {
  const { user, loading } = useAuth();

  // Still resolving auth state
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-4">
        <LoadingSpinner />
        <p className="text-xs tracking-widest uppercase text-muted-foreground">Loading</p>
      </div>
    );
  }

  // Not logged in — show login prompt
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-6">
        <div className="flex flex-col items-center gap-6 max-w-sm w-full text-center">
          <DiamondMark className="w-8 h-8 text-primary" />
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Sakred Admin</h1>
            <p className="text-sm text-muted-foreground">
              Sign in with your Manus account to manage quotes and inventory.
            </p>
          </div>
          <Button
            className="w-full tracking-widest uppercase text-xs"
            onClick={() => (window.location.href = getLoginUrl())}
          >
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  // Logged in but not admin
  if (user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-6">
        <div className="flex flex-col items-center gap-6 max-w-sm w-full text-center">
          <DiamondMark className="w-8 h-8 text-muted-foreground" />
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Access Denied</h1>
            <p className="text-sm text-muted-foreground">
              Your account does not have admin privileges.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full tracking-widest uppercase text-xs"
            onClick={() => (window.location.href = "/")}
          >
            Back to Site
          </Button>
        </div>
      </div>
    );
  }

  // Authenticated admin — render the page
  return <>{children}</>;
}
