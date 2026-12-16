"use client";

import { PanelModuleView } from "@/components/layout/panel-module-view";

export default function AdminUsersPage() {
  return <PanelModuleView panelRole="BRANCH_ADMIN" initialView="users" />;
}
