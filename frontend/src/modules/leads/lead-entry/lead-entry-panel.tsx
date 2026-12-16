"use client";

import React, { useState } from "react";
import { LeadEntryDashboard } from "./lead-entry-dashboard";
import { SingleLeadForm } from "./single-lead-form";
import { BulkLeadUpload } from "./bulk-lead-upload";
import { LeadSuccessScreen } from "./lead-success-screen";
import { LeadEntryLogin } from "./lead-entry-login";
import { LeadSubmissionResponse } from "@/types/lead-entry";
import { useCRMStore } from "@/store/use-crm-store";

export function LeadEntryPanel() {
  const isAuthenticated = useCRMStore((state) => state.isAuthenticated);
  const user = useCRMStore((state) => state.user);

  const [currentStep, setCurrentStep] = useState<"dashboard" | "single" | "bulk" | "success">("dashboard");
  const [submissionResult, setSubmissionResult] = useState<LeadSubmissionResponse | null>(null);

  // If user is not authenticated or not in lead entry scope, show restricted login page
  if (!isAuthenticated || !user) {
    return <LeadEntryLogin />;
  }

  const handleSingleSubmitted = (result: LeadSubmissionResponse) => {
    setSubmissionResult(result);
    setCurrentStep("success");
  };

  if (currentStep === "single") {
    return (
      <SingleLeadForm
        onBackToDashboard={() => setCurrentStep("dashboard")}
        onSubmitted={handleSingleSubmitted}
      />
    );
  }

  if (currentStep === "bulk") {
    return (
      <BulkLeadUpload
        onBackToDashboard={() => setCurrentStep("dashboard")}
        onImportCompleted={() => setCurrentStep("dashboard")}
      />
    );
  }

  if (currentStep === "success" && submissionResult) {
    return (
      <LeadSuccessScreen
        result={submissionResult}
        onAddAnother={() => setCurrentStep("single")}
        onBackToDashboard={() => setCurrentStep("dashboard")}
      />
    );
  }

  return (
    <LeadEntryDashboard
      onOpenSingleLead={() => setCurrentStep("single")}
      onOpenBulkUpload={() => setCurrentStep("bulk")}
    />
  );
}
