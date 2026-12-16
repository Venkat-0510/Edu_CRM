"use client";

import { use } from "react";
import { PanelModuleView } from "@/components/layout/panel-module-view";

interface SuperAdminPageProps {
  params: Promise<{ slug?: string[] }>;
}

export default function SuperAdminPage({ params }: SuperAdminPageProps) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug || [];
  const initialView = slug.length > 0 ? slug.join("-") : "dashboard";

  return <PanelModuleView panelRole="SUPER_ADMIN" initialView={initialView} />;
}
