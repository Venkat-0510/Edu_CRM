"use client";

import { use } from "react";
import { PanelModuleView } from "@/components/layout/panel-module-view";

interface TelecallerPageProps {
  params: Promise<{ slug?: string[] }>;
}

export default function TelecallerPage({ params }: TelecallerPageProps) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug || [];
  const initialView = slug.length > 0 ? slug.join("-") : "dashboard";

  return <PanelModuleView panelRole="TELECALLER" initialView={initialView} />;
}
