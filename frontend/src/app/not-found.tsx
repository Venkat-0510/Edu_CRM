import React from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border border-border rounded-2xl p-6 text-center space-y-4 shadow-lg">
        <div className="h-16 w-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto border border-amber-500/15">
          <AlertCircle className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">Page Not Found</h2>
          <p className="text-xs text-muted-foreground leading-normal">
            The requested page does not exist or has been moved to a different path.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex justify-center w-full rounded-xl bg-primary text-white text-xs py-2.5 font-bold hover:bg-primary/90 transition-colors shadow-sm"
        >
          Return to Home
        </Link>
      </div>
    </div>
  );
}
