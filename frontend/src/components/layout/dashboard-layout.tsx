"use client";

import React from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { useCRMStore } from "@/store/use-crm-store";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
  currentView: string;
  onViewChange: (view: string) => void;
}

export function DashboardLayout({ children, currentView, onViewChange }: DashboardLayoutProps) {
  const { sidebarCollapsed, subSidebarOpen, setMobileSidebarOpen } = useCRMStore();
  const [isDesktop, setIsDesktop] = React.useState(true);

  React.useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isSidebarExpanded = !sidebarCollapsed && subSidebarOpen;

  return (
    <div className="h-screen w-full bg-[#F8FAFC] text-[#111827] flex overflow-hidden">
      {/* Dual-Rail Sidebar (Sagepilot #111827 Dark Slate + #635BDB Indigo-Violet) */}
      <Sidebar currentView={currentView} onViewChange={onViewChange} />

      {/* Main Container - Full Height, Sagepilot #F8FAFC Page Background */}
      <div
        className={cn(
          "flex-1 flex flex-col min-w-0 max-w-full h-screen overflow-hidden bg-[#F8FAFC] transition-all duration-300 ease-in-out pl-0",
          isSidebarExpanded ? "lg:pl-[284px]" : "lg:pl-[64px]"
        )}
      >
        {/* Universal Topbar */}
        <Topbar currentView={currentView} onViewChange={onViewChange} />

        {/* Content Page Canvas - 100% Completely Filled */}
        <main className="relative z-0 flex-1 w-full max-w-full min-w-0 h-full max-h-full overflow-hidden bg-[#F8FAFC] flex flex-col p-0">
          <div className="flex-1 w-full h-full min-w-0 min-h-0 overflow-y-auto bg-[#F8FAFC] flex flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
