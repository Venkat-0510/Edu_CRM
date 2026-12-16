import { useState, useEffect, useMemo } from "react";
import { useCRMStore } from "@/store/use-crm-store";
import { mockUsers } from "@/mock/user-mock";

export interface SystemStaffUser {
  id: string;
  employeeCode?: string;
  employeeId?: string;
  name: string;
  email?: string;
  mobile?: string;
  role: string;
  branchId?: string;
  branchName?: string;
  branch?: string;
  status?: string;
}

const resolveUserBranchName = (rawBranch: any, branchObj: any): string => {
  if (branchObj && typeof branchObj === "object") {
    if (branchObj.branchName) return branchObj.branchName;
    if (branchObj.name) return branchObj.name;
  }
  if (rawBranch && typeof rawBranch === "object") {
    if (rawBranch.branchName) return rawBranch.branchName;
    if (rawBranch.name) return rawBranch.name;
  }

  const str = String(rawBranch || branchObj || "").trim();
  if (!str || str === "undefined" || str === "null") return "-";

  // Check system branches saved in localStorage
  if (typeof window !== "undefined") {
    try {
      const localBranches = JSON.parse(localStorage.getItem("system_branches_list") || "[]");
      if (Array.isArray(localBranches)) {
        const found = localBranches.find(
          (b: any) =>
            b.id === str ||
            b.code === str ||
            b.branchCode === str ||
            (b.name && b.name.toLowerCase() === str.toLowerCase())
        );
        if (found && (found.name || found.branchName)) {
          return found.name || found.branchName;
        }
      }
    } catch (e) {}
  }

  const lower = str.toLowerCase();
  if (lower.includes("vvfgc") || lower === "5ef73fc7-4c86-497a-a1db-e0b3574ec6c6" || lower === "7f97645c-3139-4f3d-b213-f7d2c4305305" || lower === "branch-vvfgc" || lower === "vg1") return "VVFGC";
  if (lower.includes("vsfgc") || lower === "9522bca4-e788-4dfb-bee9-932b37f62570" || lower === "90784d06-bc70-405b-8869-b3ccb462cab2" || lower === "d4c55123-12d7-4823-84a0-62e4aef67a31" || lower === "branch-vsfgc" || lower === "vg2") return "VSFGC";
  if (lower.includes("v-tech") || lower.includes("vtech") || lower === "7f258702-b58d-4e7c-b08f-710c359250aa" || lower === "30cbc832-cff7-4e51-b566-2c4aa74aa0bc" || lower === "branch-vtech" || lower === "vg3") return "V-TECH SOLUTIONS";

  return str;
};

const DEFAULT_FALLBACK_STAFF: SystemStaffUser[] = [
  {
    id: "usr-telecaller-1",
    employeeCode: "EMP-TC01",
    name: "Arun Kumar",
    email: "arun@gmail.com",
    mobile: "+91 98450 11111",
    role: "Telecaller",
    branchName: "V-TECH SOLUTIONS",
    branch: "V-TECH SOLUTIONS",
    status: "Active",
  },
  {
    id: "usr-counselor-1",
    employeeCode: "EMP-CS01",
    name: "Ram S",
    email: "ram@gmail.com",
    mobile: "+91 98450 22222",
    role: "Counselor",
    branchName: "V-TECH SOLUTIONS",
    branch: "V-TECH SOLUTIONS",
    status: "Active",
  },
  {
    id: "usr-counselor-2",
    employeeCode: "EMP-CS02",
    name: "Priya Nair",
    email: "priya.nair@vidyavahini.edu.in",
    mobile: "+91 98450 33333",
    role: "Counselor",
    branchName: "VVFGC",
    branch: "VVFGC",
    status: "Active",
  },
  {
    id: "usr-telecaller-2",
    employeeCode: "EMP-TC02",
    name: "Divya Rao",
    email: "divya.rao@vidyavahini.edu.in",
    mobile: "+91 98450 44444",
    role: "Telecaller",
    branchName: "VSFGC",
    branch: "VSFGC",
    status: "Active",
  },
];

export function useSystemUsers() {
  const [systemUsers, setSystemUsers] = useState<SystemStaffUser[]>([]);
  const [loading, setLoading] = useState(true);

  const store = useCRMStore();
  const currentUser = store?.user || null;
  const activePanel = store?.activePanel || "BRANCH_ADMIN";
  const selectedBranchId = store?.selectedBranchId || "branch-all";

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    (activePanel as string) === "superadmin" ||
    Boolean((currentUser?.designation || currentUser?.roleTemplate || currentUser?.role || "").toLowerCase().includes("super admin")) ||
    Boolean((currentUser?.designation || currentUser?.roleTemplate || currentUser?.role || "").toLowerCase().includes("superadmin"));

  // Determine active branch name for filtering
  const userBranchId = currentUser?.branchId || currentUser?.branch_id || (selectedBranchId !== "branch-all" ? selectedBranchId : undefined);
  const rawActiveBranch = currentUser?.branchName || currentUser?.branch || selectedBranchId || "";
  const resolvedActiveBranch = resolveUserBranchName(userBranchId || rawActiveBranch, rawActiveBranch);
  const normalizedActiveBranchName = (resolvedActiveBranch || "").toLowerCase().trim();

  useEffect(() => {
    let isMounted = true;
    const fetchUsers = async () => {
      try {
        let apiUsers: any[] = [];
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        let url = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users?limit=1000`;

        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        const reqHeaders: Record<string, string> = {};
        if (token) reqHeaders["Authorization"] = `Bearer ${token}`;

        const res = await fetch(url, {
          signal: controller.signal,
          headers: reqHeaders,
        }).catch(() => null);
        clearTimeout(timeoutId);

        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data && json.data.items && Array.isArray(json.data.items)) {
            apiUsers = json.data.items;
          }
        } else if (token) {
          // Staff roles without users.view (e.g. Telecaller / Counselor) can load scoped branch counselors
          const cRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/counselors`, {
            headers: reqHeaders,
          }).catch(() => null);
          if (cRes && cRes.ok) {
            const cJson = await cRes.json().catch(() => null);
            if (cJson && cJson.success && cJson.data && Array.isArray(cJson.data.items)) {
              apiUsers = cJson.data.items;
            }
          }
        }

        let localUsers: any[] = [];
        if (typeof window !== "undefined") {
          try {
            const stored = JSON.parse(localStorage.getItem("system_created_users") || "[]");
            if (Array.isArray(stored)) {
              localUsers = stored.filter((u: any) => {
                const em = (u.email || "").toLowerCase();
                const cd = (u.employeeCode || u.employeeId || "").toUpperCase();
                const dg = `${u.designation || ""} ${u.role || ""}`.toLowerCase();
                return !em.includes("crafzio") && !cd.includes("CRAFZIO") && !dg.includes("crafzio") && em !== "admin@crafzio.com";
              });
            }
          } catch (e) {
            localUsers = [];
          }
        }

        // Put localUsers first so locally updated roles/designations take precedence over stale API results
        const localMap = new Map<string, any>();
        localUsers.forEach((lu) => {
          if (lu.id) localMap.set(lu.id, lu);
          if (lu.email) localMap.set(lu.email.toLowerCase(), lu);
        });

        const mergedApiUsers = apiUsers.map((au) => {
          const override = localMap.get(au.id) || (au.email && localMap.get(au.email.toLowerCase()));
          return override ? { ...au, ...override } : au;
        });

        let combinedRaw: any[] = [...localUsers, ...mergedApiUsers];

        const userMap = new Map<string, SystemStaffUser>();

        combinedRaw.forEach((u: any) => {
          // Ignore deleted users, super admin platform accounts, or Crafzio platform owner
          if (u.status === "DELETED" || u.deletedAt) return;
          const checkEmail = (u.email || '').toLowerCase().trim();
          const checkEmp = (u.employeeCode || u.employeeId || '').toUpperCase().trim();
          const checkRole = `${u.designation || ''} ${u.roleTemplate || ''} ${u.role || ''} ${u.permissionTemplate?.name || ''}`.toLowerCase();
          if (
            checkEmail.includes("crafzio") ||
            checkEmp.includes("CRAFZIO") ||
            checkRole.includes("crafzio") ||
            checkEmail === "admin@crafzio.com" ||
            checkRole.includes("super admin") ||
            checkRole.includes("superadmin") ||
            checkRole.includes("organization admin") ||
            checkRole.includes("org admin")
          ) return;

          const fullName = `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.name || u.email || "User";

          const id = u.id || u.employeeId || u.employeeCode || u.name;
          const empCode = u.employeeCode || u.employeeId || (u.id && String(u.id).startsWith("EMP") ? u.id : undefined);
          const emailVal = u.email || "";
          const mobileVal = u.mobile || u.phone || u.mobileNumber || u.phoneNumber || u.alternateMobile || "";
          const statusVal = u.status === "INACTIVE" || u.status === "Inactive" ? "Inactive" : "Active";

          const role = u.permissionTemplate?.name || u.designation || u.roleTemplate || u.role || "Staff";
          const uBranchId = u.branchId || u.branch?.id || u.branch_id;
          const uBranchRaw = resolveUserBranchName(uBranchId || u.branch, u.branch);
          const uBranchNormalized = uBranchRaw.toLowerCase().trim();

          // Branch isolation check:
          if (!isSuperAdmin && normalizedActiveBranchName && normalizedActiveBranchName !== "all branches" && normalizedActiveBranchName !== "branch-all" && normalizedActiveBranchName !== "-") {
            const isSameBranch =
              !uBranchNormalized ||
              uBranchNormalized === "-" ||
              uBranchNormalized === normalizedActiveBranchName ||
              uBranchNormalized.includes(normalizedActiveBranchName) ||
              normalizedActiveBranchName.includes(uBranchNormalized) ||
              (normalizedActiveBranchName.includes("v-tech") && (uBranchNormalized.includes("v-tech") || uBranchNormalized.includes("vtech"))) ||
              (normalizedActiveBranchName.includes("vvfgc") && uBranchNormalized.includes("vvfgc")) ||
              (normalizedActiveBranchName.includes("vsfgc") && uBranchNormalized.includes("vsfgc"));

            if (!isSameBranch) {
              return; // Exclude cross-branch user
            }
          }

          const nameKey = fullName.toLowerCase().trim();
          const existingKey = Array.from(userMap.keys()).find((k) => {
            const item = userMap.get(k);
            return item && (item.id === id || (item.name.toLowerCase().trim() === nameKey && nameKey !== "user"));
          });

          if (!existingKey) {
            userMap.set(id, {
              id,
              employeeCode: empCode,
              employeeId: empCode,
              name: fullName,
              email: emailVal,
              mobile: mobileVal,
              role,
              branchId: uBranchId,
              branchName: uBranchRaw,
              branch: uBranchRaw,
              status: statusVal,
            });
          } else {
            const existing = userMap.get(existingKey)!;
            if (empCode && (!existing.employeeCode || existing.employeeCode.startsWith("usr-"))) {
              existing.employeeCode = empCode;
              existing.employeeId = empCode;
            }
            if (emailVal && (!existing.email || existing.email.includes("@vidyavahini.edu.in"))) {
              existing.email = emailVal;
            }
            if (mobileVal && (!existing.mobile || existing.mobile === "+91 98450 12345" || existing.mobile === "9999999999")) {
              existing.mobile = mobileVal;
            }
            if (uBranchRaw && (!existing.branchName || existing.branchName === "undefined" || existing.branchName === "-")) {
              existing.branchName = uBranchRaw;
              existing.branch = uBranchRaw;
              existing.branchId = uBranchId;
            }
            if (role && (existing.role === "Staff" || !existing.role)) {
              existing.role = role;
            }
          }
        });

        let realUsersList = Array.from(userMap.values());
        if (realUsersList.length === 0) {
          realUsersList = DEFAULT_FALLBACK_STAFF;
        }

        if (isMounted) {
          setSystemUsers(realUsersList);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setSystemUsers(DEFAULT_FALLBACK_STAFF);
          setLoading(false);
        }
      }
    };

    fetchUsers();

    const handleSync = () => {
      if (isMounted) fetchUsers();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("system_users_updated", handleSync);
      window.addEventListener("user_permissions_updated", handleSync);
      window.addEventListener("crm_user_role_changed", handleSync);
      window.addEventListener("storage", handleSync);
    }

    const interval = setInterval(fetchUsers, 10000);
    return () => {
      isMounted = false;
      clearInterval(interval);
      if (typeof window !== "undefined") {
        window.removeEventListener("system_users_updated", handleSync);
        window.removeEventListener("user_permissions_updated", handleSync);
        window.removeEventListener("crm_user_role_changed", handleSync);
        window.removeEventListener("storage", handleSync);
      }
    };
  }, [isSuperAdmin, userBranchId, normalizedActiveBranchName, currentUser]);

  const checkIsTelecaller = (u: any) => {
    const r = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""}`.toLowerCase().trim();
    if (r.includes("admin") || r.includes("manager")) return false;
    return r.includes("telecaller") || r.includes("tele-caller") || r.includes("tele caller") || r.includes("caller");
  };

  const checkIsCounselor = (u: any) => {
    const r = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""}`.toLowerCase().trim();
    if (r.includes("admin") || r.includes("manager")) return false;
    return r.includes("counselor") || r.includes("councellor") || r.includes("counsel");
  };

  const assignableUsers = useMemo(() => {
    return systemUsers.filter((u) => checkIsTelecaller(u) || checkIsCounselor(u));
  }, [systemUsers]);

  const assignableCounselors = useMemo(() => {
    return systemUsers.filter((u) => checkIsCounselor(u));
  }, [systemUsers]);

  return { systemUsers, assignableUsers, assignableCounselors, loading };
}

