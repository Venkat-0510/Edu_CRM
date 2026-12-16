"use client";

import React, { useState } from "react";

interface UserAvatarProps {
  src?: string | null;
  name?: string;
  className?: string;
  alt?: string;
  fallbackClassName?: string;
  shape?: "circle" | "rounded";
}

const COLOR_VARIANTS = [
  "bg-blue-100 text-blue-700 ring-1 ring-blue-300/60",
  "bg-purple-100 text-purple-700 ring-1 ring-purple-300/60",
  "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300/60",
  "bg-indigo-100 text-indigo-700 ring-1 ring-indigo-300/60",
  "bg-rose-100 text-rose-700 ring-1 ring-rose-300/60",
  "bg-amber-100 text-amber-700 ring-1 ring-amber-300/60",
  "bg-teal-100 text-teal-700 ring-1 ring-teal-300/60",
];

function getInitials(name?: string): string {
  if (!name || !name.trim()) return "S";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getColor(name?: string): string {
  if (!name || !name.trim()) return COLOR_VARIANTS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % COLOR_VARIANTS.length;
  return COLOR_VARIANTS[index];
}

export function UserAvatar({
  src,
  name = "Student",
  className = "h-8 w-8 rounded-full object-cover ring-1 ring-slate-200",
  alt,
  fallbackClassName,
  shape = "circle",
}: UserAvatarProps) {
  const [imageError, setImageError] = useState(false);
  const cleanSrc = typeof src === "string" ? src.trim() : null;
  const hasValidSrc = Boolean(cleanSrc && cleanSrc !== "" && cleanSrc !== "null" && cleanSrc !== "undefined");

  if (!hasValidSrc || imageError) {
    const initials = getInitials(name);
    const colorClass = getColor(name);
    const roundedClass = shape === "circle" ? "rounded-full" : "rounded-2xl";

    return (
      <div
        className={`flex items-center justify-center font-bold select-none flex-shrink-0 ${colorClass} ${className} ${roundedClass} ${fallbackClassName || ""}`}
        title={name}
        aria-label={alt || name}
      >
        <span className="text-inherit leading-none tracking-tight text-center">{initials}</span>
      </div>
    );
  }

  return (
    <img
      src={cleanSrc!}
      alt={alt || name}
      className={className}
      onError={() => setImageError(true)}
    />
  );
}

