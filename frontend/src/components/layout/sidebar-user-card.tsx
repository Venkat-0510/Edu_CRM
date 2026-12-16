"use client";

import React from "react";
import { useCRMStore } from "@/store/use-crm-store";
import { cn } from "@/lib/utils";

interface SidebarUserCardProps {
  onNavigate: (viewId: string) => void;
  className?: string;
}

export function SidebarUserCard({ onNavigate, className }: SidebarUserCardProps) {
  const { user, activePanel } = useCRMStore();

  const displayName =
    (user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : user?.name) ||
    "Jithin Gowda";

  const initials = (() => {
    if (user?.firstName) {
      return `${user.firstName[0]}${user.lastName ? user.lastName[0] : ""}`.toUpperCase();
    }
    if (user?.name) {
      const parts = user.name.trim().split(" ");
      return parts.length > 1
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : user.name.slice(0, 2).toUpperCase();
    }
    return "JG";
  })();

  const roleText = (() => {
    // 1. Super Admin Panel has global multi-branch access across all branches
    const isSuperAdmin =
      activePanel === "SUPER_ADMIN" ||
      user?.isSuperAdmin === true ||
      user?.email === "admin@vtech.com" ||
      user?.email === "admin@vg.com" ||
      user?.role === "SUPER_ADMIN" ||
      (user?.roleTemplate || "").toLowerCase().includes("super admin") ||
      (user?.designation || "").toLowerCase().includes("super admin");

    if (isSuperAdmin) {
      return "Super Admin";
    }

    if (activePanel === "CRAFZIO_ADMIN" || user?.role === "CRAFZIO_ADMIN") {
      return "Platform Owner";
    }

    // 2. Branch Admin Panel has access isolated only to their specific branch
    if (activePanel === "BRANCH_ADMIN" || user?.role === "BRANCH_ADMIN") {
      return "Branch Admin";
    }

    if (activePanel === "COUNSELOR" || (user?.roleTemplate || "").toLowerCase().includes("counselor")) {
      return "Counselor";
    }

    if (activePanel === "TELECALLER" || (user?.roleTemplate || "").toLowerCase().includes("telecaller")) {
      return "Telecaller";
    }

    const raw =
      user?.roleTemplate ||
      user?.designation ||
      user?.role ||
      "Branch Admin";

    return raw
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c: string) => c.toUpperCase());
  })();

  return (
    <div className={cn("relative w-full", className)}>
      {/* The Pinned Card in Dark Slate */}
      <button
        type="button"
        onClick={() => {
          const currentUserId = user?.id || user?.email || "usr-1";
          if (typeof window !== "undefined") {
            localStorage.setItem("system_selected_user_id", currentUserId);
            window.dispatchEvent(new CustomEvent("crm_open_user_profile", { detail: { userId: currentUserId } }));
          }
          onNavigate("profile");
        }}
        className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-slate-800/80 border border-slate-700/80 hover:border-[#635BDB] hover:bg-slate-800 transition-all text-left cursor-pointer group shadow-xs"
        title="View Profile"
      >
        {/* Avatar circle */}
        <div className="h-8 w-8 rounded-full bg-[#635BDB] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs overflow-hidden">
          {user?.profilePhoto ? (
            <img src={user.profilePhoto} alt={displayName} className="h-full w-full object-cover" />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        {/* User Info */}
        <div className="flex-1 min-w-0 pr-1">
          <div className="text-xs font-bold text-slate-200 truncate group-hover:text-white transition-colors">
            {displayName}
          </div>
          <div className="text-[10px] text-slate-400 font-semibold truncate tracking-wider">
            {roleText}
          </div>
        </div>
      </button>
    </div>
  );
}
