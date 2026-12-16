import { useState, useEffect, useMemo } from "react";
import { mockBranches, BranchRecord } from "@/mock/branch-mock";
import { useCRMStore } from "@/store/use-crm-store";

export function useSystemBranches() {
  const [branches, setBranches] = useState<BranchRecord[]>(mockBranches);
  const [loading, setLoading] = useState(true);
  const store = useCRMStore();
  const storeOrganizations = store?.organizations || [];

  useEffect(() => {
    let isMounted = true;
    const fetchBranches = async () => {
      let activeBranchList: BranchRecord[] = [];

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches?limit=100`, {
          signal: controller.signal,
          headers,
        }).catch(() => null);
        clearTimeout(timeoutId);

        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data && json.data.items && json.data.items.length > 0) {
            activeBranchList = json.data.items.map((b: any) => ({
              id: b.id,
              code: b.branchCode || `BR-${b.id.slice(0, 4)}`,
              name: b.branchCode ? `${b.branchName} (${b.branchCode})` : b.branchName,
              organization: b.organization?.organizationName || "My Organization",
              managerName: b.managerName || "Not Assigned",
              email: b.email || "",
              mobile: b.mobile || "",
              addressLine1: b.addressLine1 || "",
              city: b.city || "",
              district: b.district || "",
              state: b.state || "",
              pincode: b.pincode || "",
              type: b.type || "Main",
              status: b.status === "ACTIVE" ? "Active" : "Inactive",
              totalUsers: 0,
              activeStudents: 0,
              activeLeads: 0,
              coursesOffered: b.coursesOffered || [],
              workingHours: b.workingHours || "09:00 AM - 05:30 PM",
              weeklyHolidays: b.weeklyHolidays || ["Sunday"],
            })).filter((b: BranchRecord) => b.status === "Active");
          }
        }
      } catch (err) {
        // Fallback silently
      }

      // Merge user-created active branches from localStorage by unique ID/code
      if (typeof window !== "undefined") {
        try {
          const localBranches: BranchRecord[] = JSON.parse(localStorage.getItem("system_branches_list") || "[]");
          if (localBranches.length > 0) {
            const seenKeys = new Set(activeBranchList.map((b) => (b.id || b.code || "").toLowerCase().trim()));
            localBranches.forEach((lb) => {
              const key = (lb.id || lb.code || "").toLowerCase().trim();
              if (key && !seenKeys.has(key) && lb.status !== "Inactive" && lb.status !== "Deleted") {
                seenKeys.add(key);
                activeBranchList.push(lb);
              }
            });
          }
        } catch (e) {
          // ignore error
        }
      }

      if (isMounted) {
        setBranches(activeBranchList);
        setLoading(false);
      }
    };

    fetchBranches();
    const interval = setInterval(fetchBranches, 10000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const branchNames = useMemo(() => {
    const nameSet = new Set<string>();

    // 1. From store organizations (VSFGC, V-TECH SOLUTIONS, VVFGC)
    const storeList = storeOrganizations[0]?.branches || [];
    storeList.forEach((b: any) => {
      if (b.name && b.name !== "All Branches") {
        nameSet.add(b.name);
      }
    });

    // 2. From mock/fetched active branches
    branches.forEach((b) => {
      if (b.name && b.status !== "Inactive" && b.status !== "Deleted") {
        nameSet.add(b.name);
      }
    });

    return Array.from(nameSet);
  }, [branches, storeOrganizations]);

  return {
    branches,
    branchNames,
    loading,
  };
}
