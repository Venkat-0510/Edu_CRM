"use client";

import { PanelModuleView } from "@/components/layout/panel-module-view";

export default function AdminAdmissionsPage() {
  return <PanelModuleView panelRole="BRANCH_ADMIN" initialView="admissions" />;
}
