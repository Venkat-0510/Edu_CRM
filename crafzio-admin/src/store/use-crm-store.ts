"use client";

import { create } from "zustand";

export interface PlatformUser {
  id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email: string;
  role?: string;
  roleTemplate?: string;
  isPlatformOwner?: boolean;
  isSuperAdmin?: boolean;
  organizationId?: string;
  organizationName?: string;
  institutionName?: string;
}

interface CrafzioStoreState {
  user: PlatformUser | null;
  token: string | null;
  isAuthenticated: boolean;
  activePanel: string;
  login: (userObj: any, token: string, panelOverride?: string) => void;
  logout: () => void;
  switchToOrganizationContext: (org: {
    id: string;
    name: string;
    code?: string;
    plan?: string;
    status?: string;
    logo?: string;
    [key: string]: any;
  }) => void;
}

const getInitialToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
};

const getInitialUser = (): PlatformUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const useCRMStore = create<CrafzioStoreState>((set) => ({
  user: getInitialUser(),
  token: getInitialToken(),
  isAuthenticated: Boolean(getInitialToken()),
  activePanel: "CRAFZIO_ADMIN",

  login: (userObj, token, panelOverride) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(userObj));
    }
    set({
      user: userObj,
      token,
      isAuthenticated: true,
      activePanel: panelOverride || "CRAFZIO_ADMIN",
    });
  },

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },

  switchToOrganizationContext: (org) => {
    if (typeof window !== "undefined") {
      const crmUrl = process.env.NEXT_PUBLIC_CRM_URL || "http://localhost:3000";
      const token = localStorage.getItem("token") || "";
      const targetUrl = `${crmUrl}?orgId=${encodeURIComponent(org.id)}${token ? "" : ""}`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
  },
}));
