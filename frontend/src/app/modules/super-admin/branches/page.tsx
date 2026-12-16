"use client";

import { PanelModuleView } from "@/components/layout/panel-module-view";

export default function SuperAdminBranchesPage() {
  return <PanelModuleView panelRole="SUPER_ADMIN" initialView="branches" />;
}
