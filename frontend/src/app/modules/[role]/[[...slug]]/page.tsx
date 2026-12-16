"use client";

import { use } from "react";
import { PanelModuleView } from "@/components/layout/panel-module-view";
import { PanelType } from "@/store/use-crm-store";

interface DynamicModulePageProps {
  params: Promise<{ role: string; slug?: string[] }>;
}

export default function DynamicModulePage({ params }: DynamicModulePageProps) {
  const resolvedParams = use(params);
  const rawRole = (resolvedParams?.role || "").toLowerCase().trim();
  const slug = resolvedParams?.slug || [];
  const initialView = slug.length > 0 ? slug.join("-") : "dashboard";

  let panelRole: PanelType = "CUSTOM";
  if (rawRole === "admin" || rawRole === "branch-admin") {
    panelRole = "BRANCH_ADMIN";
  } else if (rawRole === "super-admin" || rawRole === "superadmin") {
    panelRole = "SUPER_ADMIN";
  } else if (rawRole === "telecaller") {
    panelRole = "TELECALLER";
  } else if (rawRole === "counsilor" || rawRole === "counselor") {
    panelRole = "COUNSELOR";
  } else if (rawRole === "lead-entry") {
    panelRole = "LEAD_ENTRY";
  }

  return <PanelModuleView panelRole={panelRole} initialView={initialView} />;
}
