"use client";

import { use } from "react";
import { PanelModuleView } from "@/components/layout/panel-module-view";

interface LeadEntryPageProps {
  params: Promise<{ slug?: string[] }>;
}

export default function LeadEntryPage({ params }: LeadEntryPageProps) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug || [];
  const initialView = slug.length > 0 ? slug.join("-") : "form";

  return <PanelModuleView panelRole="LEAD_ENTRY" initialView={initialView} />;
}
