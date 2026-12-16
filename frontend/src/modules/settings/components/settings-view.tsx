"use client";

import React from "react";
import { IntegrationsView } from "./integrations-view";
import { OrganizationSettingsView } from "./organization-settings-view";

export { IntegrationsView } from "./integrations-view";
export { OrganizationSettingsView } from "./organization-settings-view";

interface SettingsViewProps {
  initialTab?: "integrations" | "api-keys" | "lead-sources" | "general" | "settings";
  mode?: "integrations" | "settings";
  onViewChange?: (view: string) => void;
}

export function SettingsView({ initialTab, mode = "settings", onViewChange }: SettingsViewProps) {
  if (mode === "integrations" || initialTab === "integrations" || initialTab === "api-keys" || initialTab === "lead-sources") {
    return <IntegrationsView initialTab={initialTab === "general" || initialTab === "settings" ? "integrations" : initialTab} onViewChange={onViewChange} />;
  }

  return <OrganizationSettingsView onViewChange={onViewChange} />;
}
