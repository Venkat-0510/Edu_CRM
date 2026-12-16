"use client";

import React from "react";
import { CrafzioAdminLayout } from "@/modules/crafzio-admin/components/crafzio-admin-layout";

export default function CrafzioPlatformHomePage() {
  return (
    <CrafzioAdminLayout
      onSwitchToCRM={() => {
        if (typeof window !== "undefined") {
          window.location.href = process.env.NEXT_PUBLIC_CRM_URL || "http://localhost:3000";
        }
      }}
    />
  );
}
