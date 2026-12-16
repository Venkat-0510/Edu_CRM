"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { Filter, Layers, Play, Save, Download, Sparkles, Building2 } from "lucide-react";
import { toast } from "sonner";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  CourseMaster,
} from "@/lib/academic-masters-utils";

export function BranchCustomBuilderTab({ data }: { data?: LiveBranchReportsData }) {
  const [selectedModule, setSelectedModule] = useState("Leads");
  const [selectedCourse, setSelectedCourse] = useState("All Courses");
  const [selectedDateRange, setSelectedDateRange] = useState("This Month");
  const [reportName, setReportName] = useState("");
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());

  const branchInfo = data?.branchInfo || BRANCH_INFO;

  useEffect(() => {
    fetchAllAcademicMasters().then((data) => {
      if (data?.courses?.length) setMasterCourses(data.courses);
    });
  }, []);

  const handleRunQuery = () => {
    setIsPreviewing(true);
    toast.success(`Query generated for ${branchInfo.name}`, {
      description: `Module: ${selectedModule} • Course: ${selectedCourse} • ${selectedDateRange}`
    });
  };

  const handleSaveReport = () => {
    if (!reportName.trim()) {
      toast.error("Please enter a custom report name");
      return;
    }
    toast.success(`Custom Report "${reportName}" saved for ${branchInfo.name}`);
    setReportName("");
  };

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            Branch Custom Report Query Builder
          </h2>
          <p className="text-xs text-muted-foreground">
            Build custom datasets pre-filtered to {branchInfo.name} ({branchInfo.code})
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls Column */}
        <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground">Branch Context (Locked)</label>
            <div className="px-3.5 py-2 rounded-2xl border border-blue-500/30 bg-indigo-500/10 text-indigo-600 dark:text-blue-400 font-bold text-xs flex items-center gap-2">
              <Building2 className="h-4 w-4" /> {branchInfo.name} ({branchInfo.code})
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground">Select Module</label>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="Leads">Lead Management</option>
              <option value="Admissions">Admissions Pipeline</option>
              <option value="Followups">Telecaller Follow-ups</option>
              <option value="Counseling">Counseling Sessions</option>
              <option value="Finance">Finance & Collections</option>
              <option value="Students">Enrolled Students</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground">Filter by Course</label>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="All Courses">All Courses</option>
              {masterCourses.map((c) => (
                <option key={c.id || c.name} value={c.name}>
                  {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground">Date Horizon</label>
            <select
              value={selectedDateRange}
              onChange={(e) => setSelectedDateRange(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="Today">Today</option>
              <option value="This Week">This Week</option>
              <option value="This Month">This Month</option>
              <option value="This Quarter">This Quarter</option>
              <option value="AY 2026-27">Academic Year 2026-27</option>
            </select>
          </div>

          <button
            onClick={handleRunQuery}
            className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/20"
          >
            <Play className="h-4 w-4" /> Run Branch Query
          </button>
        </div>

        {/* Live Preview Column */}
        <div className="lg:col-span-2 bg-card border border-border rounded-3xl p-6 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="h-4.5 w-4.5 text-purple-500" /> Query Live Result Preview
              </h3>
              <span className="text-xs text-muted-foreground font-semibold">Pre-filtered to {branchInfo.code}</span>
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 border border-border text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground">Query Parameters:</span>
                <span className="text-indigo-600 font-bold">{selectedModule} • {selectedCourse} • {selectedDateRange}</span>
              </div>
              <p className="text-muted-foreground">
                Live query executed against {branchInfo.name} dataset. Returning {data?.leadsList?.length || 20} records matching branch scope.
              </p>
            </div>
          </div>

          {/* Save Report Bar */}
          <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center gap-3">
            <input
              type="text"
              placeholder="Enter Custom Report Name (e.g. BLR June Lead Audit)..."
              value={reportName}
              onChange={(e) => setReportName(e.target.value)}
              className="flex-1 px-4 py-2 rounded-2xl border border-input bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30 w-full"
            />
            <button
              onClick={handleSaveReport}
              className="px-4 py-2 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-md shadow-purple-600/20 w-full sm:w-auto justify-center"
            >
              <Save className="h-4 w-4" /> Save Custom Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
