"use client";

import { use } from "react";
import { PanelModuleView } from "@/components/layout/panel-module-view";

interface CrafzioAdminPageProps {
  params: Promise<{ slug?: string[] }>;
}

export default function CrafzioAdminPage({ params }: CrafzioAdminPageProps) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug || [];
  const initialView = slug.length > 0 ? slug.join("-") : "dashboard";

  return <PanelModuleView panelRole="CRAFZIO_ADMIN" initialView={initialView} />;
}
