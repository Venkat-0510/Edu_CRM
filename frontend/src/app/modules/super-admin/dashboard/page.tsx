"use client";

import { PanelModuleView } from "@/components/layout/panel-module-view";

export default function SuperAdminDashboardPage() {
  return <PanelModuleView panelRole="SUPER_ADMIN" initialView="dashboard" />;
}
