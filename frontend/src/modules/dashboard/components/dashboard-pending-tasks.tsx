"use client";

import React from "react";
import { DashboardTasksResponse } from "../types/dashboard.types";
import { TaskWidget } from "./widgets/task-widget";

interface DashboardPendingTasksProps {
  title?: string;
  data: DashboardTasksResponse | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

export function DashboardPendingTasks(props: DashboardPendingTasksProps) {
  return <TaskWidget {...props} />;
}

