"use client";

import React from "react";
import { Check, UserPlus, PhoneCall, Calendar, GraduationCap, FileText, IndianRupee, UserCheck } from "lucide-react";

export type CRMStage =
  | "lead"
  | "telecaller"
  | "followup"
  | "counseling"
  | "admission"
  | "finance"
  | "student";

interface CRMLifecycleStepperProps {
  currentStage: CRMStage;
}

export function CRMLifecycleStepper({ currentStage }: CRMLifecycleStepperProps) {
  const stages: { id: CRMStage; label: string; stageNo: number; icon: any }[] = [
    { id: "lead", label: "Lead Created", stageNo: 1, icon: UserPlus },
    { id: "telecaller", label: "Telecaller Queue", stageNo: 2, icon: PhoneCall },
    { id: "followup", label: "Follow-up", stageNo: 3, icon: Calendar },
    { id: "counseling", label: "Counseling", stageNo: 4, icon: GraduationCap },
    { id: "admission", label: "Admission", stageNo: 5, icon: FileText },
    { id: "finance", label: "Finance & Fee", stageNo: 6, icon: IndianRupee },
    { id: "student", label: "Active Student", stageNo: 7, icon: UserCheck },
  ];

  const currentStageIndex = stages.findIndex((s) => s.id === currentStage);

  return (
    <div className="w-full bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs mb-6 overflow-x-auto">
      <div className="flex items-center justify-between min-w-[700px] relative">
        {/* Progress Background Connecting Line */}
        <div className="absolute left-6 right-6 top-4 h-1 bg-slate-100 -z-0" />
        <div
          className="absolute left-6 top-4 h-1 bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-600 transition-all duration-500 -z-0"
          style={{
            width: `${(currentStageIndex / (stages.length - 1)) * 100}%`,
          }}
        />

        {/* Stage Nodes */}
        {stages.map((stage, idx) => {
          const isCompleted = idx < currentStageIndex;
          const isCurrent = idx === currentStageIndex;
          const Icon = stage.icon;

          return (
            <div key={stage.id} className="flex flex-col items-center relative z-10">
              <div
                className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isCompleted
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : isCurrent
                    ? "bg-indigo-600 text-white ring-4 ring-indigo-100 shadow-md shadow-indigo-600/20 scale-110"
                    : "bg-white border-2 border-slate-200 text-slate-400"
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </div>
              <span
                className={`text-[11px] font-bold mt-2 whitespace-nowrap ${
                  isCurrent
                    ? "text-indigo-600"
                    : isCompleted
                    ? "text-emerald-700"
                    : "text-slate-400"
                }`}
              >
                Stage {stage.stageNo}: {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
