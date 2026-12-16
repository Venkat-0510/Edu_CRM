"use client";

import { use } from "react";
import { PanelModuleView } from "@/components/layout/panel-module-view";

interface AccountantPageProps {
  params: Promise<{ slug?: string[] }>;
}

export default function AccountantPage({ params }: AccountantPageProps) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug || [];
  const initialView = slug.length > 0 ? slug.join("-") : "dashboard";

  return <PanelModuleView panelRole="CUSTOM" initialView={initialView} />;
}
