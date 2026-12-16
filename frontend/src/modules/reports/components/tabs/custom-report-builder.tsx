"use client";

import React, { useState, useEffect } from "react";
import { ReportItem } from "@/mock/reports-mock";
import { useCRMStore } from "@/store/use-crm-store";
import {
  Wand2,
  Filter,
  Layers,
  Calendar,
  Save,
  Play,
  CheckCircle2,
  Sparkles,
  Table as TableIcon,
  BarChart3,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  getStoredLeadSources,
  CourseMaster,
  LeadSourceMaster,
} from "@/lib/academic-masters-utils";

interface CustomReportBuilderProps {
  onSaveReport?: (newReport: ReportItem) => void;
}

const MODULE_FIELDS: Record<string, string[]> = {
  Leads: ["Lead ID", "Name", "Mobile", "Email", "Branch", "Course", "Lead Source", "Campaign", "Lead Status", "Assigned Counselor", "Created Date"],
  Admissions: ["Admission No", "Student Name", "Course", "Branch", "Batch", "Admission Date", "Total Fee", "Fee Paid", "Pending Fee", "Status"],
  Finance: ["Receipt No", "Student Name", "Course", "Branch", "Payment Mode", "Amount Paid", "Payment Date", "Transaction Ref", "Status"],
  Students: ["Student ID", "Roll No", "Full Name", "Gender", "Course", "Branch", "Batch", "Academic Year", "Phone", "Status"],
  Followups: ["Followup ID", "Lead Name", "Telecaller", "Scheduled Date", "Completed Date", "Response Status", "Remarks"],
  Counseling: ["Session ID", "Candidate Name", "Counselor", "Session Date", "Course Recommended", "Scholarship Discussed", "Outcome Status"],
  Branches: ["Branch Code", "Branch Name", "City", "State", "Active Students", "Total Revenue", "Performance Score"],
};

export function CustomReportBuilder({ onSaveReport }: CustomReportBuilderProps) {
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const userRole = (user?.roleTemplate || user?.designation || user?.role || "").toLowerCase();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || userRole.includes("super") || user?.email === "admin@vtech.com";
  const userBranchName = user?.branchName || user?.branch || "";

  const [selectedModule, setSelectedModule] = useState<string>("Leads");
  const [selectedFields, setSelectedFields] = useState<string[]>([
    "Lead ID",
    "Name",
    "Course",
    "Branch",
    "Lead Source",
    "Lead Status",
  ]);

  // Master Records State
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [masterLeadSources, setMasterLeadSources] = useState<LeadSourceMaster[]>(() => getStoredLeadSources());

  useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data) {
          if (data.courses?.length) setMasterCourses(data.courses);
          if (data.leadSources?.length) setMasterLeadSources(data.leadSources);
        }
      } catch (err) {
        console.warn("Failed fetching masters in custom report builder:", err);
      }
    };
    loadMasters();

    const handleUpdate = () => {
      setMasterCourses(getStoredCourses());
      setMasterLeadSources(getStoredLeadSources());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  // Filters state
  const [filterCourse, setFilterCourse] = useState("All");
  const [filterSource, setFilterSource] = useState("All");
  const [filterBranch, setFilterBranch] = useState(() => (!isSuperAdmin && userBranchName ? userBranchName : "All"));

  useEffect(() => {
    if (!isSuperAdmin && userBranchName) {
      setFilterBranch(userBranchName);
    }
  }, [isSuperAdmin, userBranchName]);

  const [filterDateRange, setFilterDateRange] = useState("This Month");
  const [groupByField, setGroupByField] = useState("Course");
  const [sortByField, setSortByField] = useState("Created Date");
  const [reportTitle, setReportTitle] = useState("BCA & Facebook Leads - Bangalore Campus Custom");

  const [hasRun, setHasRun] = useState(true);

  const availableFields = MODULE_FIELDS[selectedModule] || [];

  const handleToggleField = (field: string) => {
    if (selectedFields.includes(field)) {
      if (selectedFields.length === 1) {
        toast.error("At least one field must be selected.");
        return;
      }
      setSelectedFields(selectedFields.filter((f) => f !== field));
    } else {
      setSelectedFields([...selectedFields, field]);
    }
  };

  const handleModuleChange = (mod: string) => {
    setSelectedModule(mod);
    const fields = MODULE_FIELDS[mod] || [];
    setSelectedFields(fields.slice(0, 5));
  };

  const handleRunQuery = () => {
    setHasRun(true);
    toast.success("Custom query executed successfully", {
      description: `Loaded 168 records for ${selectedModule} module.`
    });
  };

  const handleSaveCustomReport = () => {
    if (!reportTitle) {
      toast.error("Please enter a report title.");
      return;
    }

    const newRep: ReportItem = {
      id: `rep-cust-${Date.now()}`,
      name: reportTitle,
      category: "Custom",
      generatedOn: new Date().toLocaleString(),
      generatedBy: "Current User",
      lastUpdated: "Just now",
      isCustom: true,
      module: selectedModule,
      recordsCount: 168,
    };

    onSaveReport?.(newRep);
    toast.success(`Custom report "${reportTitle}" saved to registry!`);
  };

  // Mock generated dataset preview matching user example
  const mockCustomRows = [
    { id: "LD-9012", name: "Ananya Ramesh", course: "BCA Cloud", branch: "Bangalore Main", source: "Facebook Ads", status: "Hot Lead", counselor: "Ananya S." },
    { id: "LD-9015", name: "Vikram Raj", course: "BCA Cyber", branch: "Bangalore Main", source: "Facebook Ads", status: "Admission Ready", counselor: "Rahul V." },
    { id: "LD-9018", name: "Siddharth Rao", course: "BCA Data Science", branch: "Bangalore Main", source: "Facebook Ads", status: "Followup Done", counselor: "Ananya S." },
    { id: "LD-9022", name: "Kavya Menon", course: "BCA Cloud", branch: "Bangalore Main", source: "Facebook Ads", status: "Admitted", counselor: "Priya N." },
    { id: "LD-9025", name: "Deepak Gouda", course: "BCA General", branch: "Bangalore Main", source: "Facebook Ads", status: "Hot Lead", counselor: "Karan P." },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-purple-600/10 text-purple-600 border border-purple-500/20">
            <Wand2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Interactive Custom Report Builder</h2>
            <p className="text-xs text-muted-foreground">
              Select module, pick target fields, apply dynamic multi-criteria filters, group results, and export or save queries
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRunQuery}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
          >
            <Play className="h-4 w-4" /> Run Query
          </button>
          <button
            onClick={handleSaveCustomReport}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-purple-600/20"
          >
            <Save className="h-4 w-4" /> Save Custom Report
          </button>
        </div>
      </div>

      {/* Builder Form Card */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
        {/* Report Name Input */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-foreground">Report Title</label>
          <input
            type="text"
            value={reportTitle}
            onChange={(e) => setReportTitle(e.target.value)}
            placeholder="e.g. BCA & Facebook Leads - Bangalore Campus"
            className="w-full px-4 py-2 rounded-xl border border-input bg-background text-xs text-foreground font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
        </div>

        {/* Step 1: Select Module */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-purple-500" /> Step 1: Select Data Module
          </label>
          <div className="flex flex-wrap gap-2">
            {Object.keys(MODULE_FIELDS).map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => handleModuleChange(mod)}
                className={`py-1.5 px-3.5 rounded-xl text-xs font-bold border transition-all ${
                  selectedModule === mod
                    ? "bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20"
                    : "bg-background text-foreground border-input hover:bg-muted"
                }`}
              >
                {mod}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Select Fields */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <TableIcon className="h-4 w-4 text-indigo-500" /> Step 2: Select Display Fields
          </label>
          <div className="flex flex-wrap gap-2 bg-muted/40 p-3 rounded-xl border border-border">
            {availableFields.map((field) => {
              const isChecked = selectedFields.includes(field);
              return (
                <button
                  key={field}
                  type="button"
                  onClick={() => handleToggleField(field)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                    isChecked
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-blue-400 border-blue-500/30"
                      : "bg-background text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  <input type="checkbox" checked={isChecked} readOnly className="rounded text-indigo-600 h-3 w-3" />
                  {field}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Dynamic Multi-Criteria Filters */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Filter className="h-4 w-4 text-emerald-500" /> Step 3: Configure Filters & Grouping
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-muted/40 p-4 rounded-xl border border-border">
            {/* Filter Course */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">Course</label>
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold text-foreground focus:outline-none"
              >
                <option value="All">All Courses</option>
                {masterCourses.map((c) => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Lead Source */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">Lead Source</label>
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold text-foreground focus:outline-none"
              >
                <option value="All">All Sources</option>
                {masterLeadSources.map((ls) => (
                  <option key={ls.id || ls.name} value={ls.name}>
                    {ls.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Branch (Super Admin Only) */}
            {isSuperAdmin && (
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-muted-foreground">Branch</label>
                <select
                  value={filterBranch}
                  onChange={(e) => setFilterBranch(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold text-foreground focus:outline-none"
                >
                  <option value="All">All Branches</option>
                  <option value="Bangalore Main">Bangalore Main</option>
                  <option value="Hyderabad Campus">Hyderabad Campus</option>
                  <option value="Chennai Central">Chennai Central</option>
                  <option value="Pune West">Pune West</option>
                </select>
              </div>
            )}

            {/* Filter Date Range */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">Date Range</label>
              <select
                value={filterDateRange}
                onChange={(e) => setFilterDateRange(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold text-foreground focus:outline-none"
              >
                <option value="Today">Today</option>
                <option value="This Week">This Week</option>
                <option value="This Month">This Month</option>
                <option value="This Quarter">This Quarter</option>
                <option value="Custom Range">Custom Range</option>
              </select>
            </div>

            {/* Group By */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">Group By</label>
              <select
                value={groupByField}
                onChange={(e) => setGroupByField(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold text-foreground focus:outline-none"
              >
                <option value="Course">Course</option>
                <option value="Branch">Branch</option>
                <option value="Lead Source">Lead Source</option>
                <option value="Status">Status</option>
              </select>
            </div>

            {/* Sort By */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">Sort By</label>
              <select
                value={sortByField}
                onChange={(e) => setSortByField(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold text-foreground focus:outline-none"
              >
                <option value="Created Date">Created Date (Newest First)</option>
                <option value="Name">Name (A-Z)</option>
                <option value="Status">Status</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Live Results Preview Section */}
      {hasRun && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-500" /> Query Live Result Preview (168 Matching Records)
              </h3>
              <p className="text-xs text-muted-foreground">
                Showing results for: <span className="font-bold text-foreground">Course = {filterCourse}</span> | <span className="font-bold text-foreground">Source = {filterSource}</span> | <span className="font-bold text-foreground">Branch = {filterBranch}</span> | <span className="font-bold text-foreground">Date = {filterDateRange}</span>
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  {selectedFields.map((col, idx) => (
                    <th key={idx} className="px-4 py-3">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {mockCustomRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    {selectedFields.map((col, cIdx) => {
                      let val = "-";
                      if (col.includes("ID") || col.includes("No")) val = row.id;
                      else if (col.includes("Name")) val = row.name;
                      else if (col.includes("Course")) val = row.course;
                      else if (col.includes("Branch")) val = row.branch;
                      else if (col.includes("Source")) val = row.source;
                      else if (col.includes("Status")) val = row.status;
                      else if (col.includes("Counselor")) val = row.counselor;
                      else val = "Active";

                      return (
                        <td key={cIdx} className="px-4 py-3">
                          {col.includes("Status") ? (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 font-bold text-[10px] border border-blue-500/20">
                              {val}
                            </span>
                          ) : (
                            <span className="text-foreground">{val}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
