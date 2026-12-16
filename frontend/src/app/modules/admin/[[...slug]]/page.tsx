"use client";

import { use } from "react";
import { PanelModuleView } from "@/components/layout/panel-module-view";

interface BranchAdminPageProps {
  params: Promise<{ slug?: string[] }>;
}

export default function BranchAdminPage({ params }: BranchAdminPageProps) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug || [];
  const initialView = slug.length > 0 ? slug.join("-") : "dashboard";

  return <PanelModuleView panelRole="BRANCH_ADMIN" initialView={initialView} />;
}
