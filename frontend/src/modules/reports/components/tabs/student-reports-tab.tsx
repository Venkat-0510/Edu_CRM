"use client";

import React from "react";
import { STUDENT_DEMOGRAPHICS_DATA, COURSE_DISTRIBUTION } from "@/mock/reports-mock";
import {
  Users,
  UserPlus,
  BookOpen,
  Building2,
  Layers,
  PieChart as PieIcon,
  Calendar,
} from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

export function StudentReportsTab() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  const studentReportsSummary = [
    { title: "Active Students", value: "0", icon: Users, desc: "Currently enrolled" },
    { title: "New Students", value: "0", icon: UserPlus, desc: "Academic Year 2026" },
    { title: "Course-wise Students", value: "0 Courses", icon: BookOpen, desc: "Course breakdown" },
    { title: "Branch-wise Students", value: "0 Branches", icon: Building2, desc: "Branch breakdown" },
    { title: "Batch-wise Students", value: "0 Active Batches", icon: Layers, desc: "Batch allocations" },
    { title: "Gender Ratio", value: "0% M / 0% F", icon: PieIcon, desc: "Demographics breakdown" },
    { title: "Academic Year Report", value: "AY 2026-2027", icon: Calendar, desc: "Active academic term" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-500" />
            Student Reports & Demographics
          </h2>
          <p className="text-xs text-muted-foreground">
            Student census, course distributions, gender breakdown, and batch allocations
          </p>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
        {studentReportsSummary.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="bg-card border border-border rounded-xl p-3 shadow-sm space-y-1.5 hover:border-blue-500/40 transition-colors">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold truncate">{item.title}</span>
                <Icon className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
              </div>
              <div className="text-base font-extrabold text-foreground">{item.value}</div>
              <div className="text-[10px] text-muted-foreground truncate">{item.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Gender Ratio Donut & Course Distribution Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gender Ratio Pie Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3 lg:col-span-1">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-pink-500" /> Student Gender Ratio
          </h3>
          <p className="text-xs text-muted-foreground">Demographics across all active campuses</p>

          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={STUDENT_DEMOGRAPHICS_DATA} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="count">
                  {STUDENT_DEMOGRAPHICS_DATA.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 text-xs">
            {STUDENT_DEMOGRAPHICS_DATA.map((g, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                  <span className="font-bold text-foreground">{g.gender}</span>
                </div>
                <span className="font-bold text-muted-foreground">{g.count} ({g.percentage})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Course-wise Distribution Table */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4 lg:col-span-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-500" /> Course-wise Active Enrolments & Revenue
          </h3>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">Course Name</th>
                  <th className="px-4 py-3">Active Students</th>
                  <th className="px-4 py-3">Admissions (2026)</th>
                  <th className="px-4 py-3">Annual Collection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {COURSE_DISTRIBUTION.map((course, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground">{course.course}</td>
                    <td className="px-4 py-3 font-bold text-indigo-600">{course.students}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{course.admissionsThisYear}</td>
                    <td className="px-4 py-3 text-foreground font-semibold">{course.feeTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
