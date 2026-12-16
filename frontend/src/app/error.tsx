"use client";

import React, { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Layout Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border border-border rounded-2xl p-6 text-center space-y-4 shadow-lg">
        <div className="h-16 w-16 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mx-auto border border-rose-500/15">
          <AlertCircle className="h-8 w-8 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">Something went wrong!</h2>
          <p className="text-xs text-muted-foreground leading-normal">
            An error occurred while loading this page. Please try reloading or check back later.
          </p>
        </div>
        <button
          onClick={reset}
          className="flex items-center gap-1.5 justify-center w-full rounded-xl bg-primary text-white text-xs py-2.5 font-bold hover:bg-primary/90 transition-colors shadow-sm"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Try Again</span>
        </button>
      </div>
    </div>
  );
}
