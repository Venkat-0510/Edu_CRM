"use client";

import { PanelModuleView } from "@/components/layout/panel-module-view";

export default function AdminDashboardPage() {
  return <PanelModuleView panelRole="BRANCH_ADMIN" initialView="dashboard" />;
}
