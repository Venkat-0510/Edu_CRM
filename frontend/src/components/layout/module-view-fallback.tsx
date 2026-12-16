"use client";

import React from "react";

/**
 * Shared lightweight fallback shown while a dynamically imported CRM module chunk loads.
 */
export function ModuleViewFallback() {
  return (
    <div className="flex flex-col items-center justify-center py-24 space-y-3">
      <div className="h-8 w-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
      <p className="text-xs text-slate-500 font-semibold">Loading module...</p>
    </div>
  );
}

