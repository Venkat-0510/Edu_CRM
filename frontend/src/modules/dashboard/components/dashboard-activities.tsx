"use client";

import React from "react";
import { DashboardActivitiesResponse } from "../types/dashboard.types";
import { ActivityWidget } from "./widgets/activity-widget";

interface DashboardActivitiesProps {
  title?: string;
  data: DashboardActivitiesResponse | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

export function DashboardActivities(props: DashboardActivitiesProps) {
  return <ActivityWidget {...props} />;
}

