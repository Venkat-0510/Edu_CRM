"use client";

import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

export interface SaveUserResult {
  success: boolean;
  userRecord?: any;
  isEdit: boolean;
}

const isUuid = (val?: string) =>
  Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

/**
 * Persists a user create or edit form submission to the backend Users API,
 * resolves the canonical PermissionTemplate ID and branch UUID, surfaces
 * backend errors instead of silently succeeding, and synchronizes Zustand + localStorage.
 */
export async function saveUserRecord(
  savedUser: any,
  userToEdit: any | null,
): Promise<SaveUserResult> {
  const isEdit = Boolean(userToEdit);
  const storeState = useCRMStore.getState();
  const token =
    storeState.token || (typeof window !== "undefined" ? localStorage.getItem("token") : null);

  const authHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const selectedRoleTemplate = String(
    savedUser.roleTemplate || savedUser.role || savedUser.designation || "Staff",
  ).trim();

  // Resolve permission template ID cleanly by case-insensitive trimmed name match
  let permTemplateId: string | undefined = undefined;
  let matchedTemplateName: string | undefined = undefined;
  try {
    const tplRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/permission-templates?limit=100`, {
      headers: authHeaders,
    }).catch(() => null);
    if (tplRes && tplRes.ok) {
      const tplData = await tplRes.json().catch(() => null);
      if (tplData?.success && Array.isArray(tplData?.data?.items)) {
        const match = tplData.data.items.find(
          (t: any) =>
            String(t.name || "").trim().toLowerCase() === selectedRoleTemplate.toLowerCase(),
        );
        if (match) {
          permTemplateId = match.id;
          matchedTemplateName = match.name;
        }
      }
    }
  } catch (e) {
    console.error("Could not resolve permission template ID:", e);
  }

  // Only trust savedUser.permissionTemplateId when it corresponds to a newly matched template
  if (!permTemplateId && isUuid(savedUser.permissionTemplateId) && !isEdit) {
    permTemplateId = savedUser.permissionTemplateId;
  } else if (
    !permTemplateId &&
    isUuid(savedUser.permissionTemplateId) &&
    isEdit &&
    selectedRoleTemplate.toLowerCase() === String(userToEdit?.roleTemplate || "").trim().toLowerCase()
  ) {
    permTemplateId = savedUser.permissionTemplateId;
  }

  // Resolve branch UUID and branch Name
  const currentUser = storeState.user;
  const selectedBranchId = storeState.selectedBranchId;
  const allBranches = storeState.organizations[0]?.branches || [];

  let rawBranchInput =
    savedUser.branchId ||
    savedUser.branch ||
    currentUser?.branchId ||
    currentUser?.branchName ||
    (typeof currentUser?.branch === "string" ? currentUser?.branch : currentUser?.branch?.name) ||
    selectedBranchId ||
    "";
  let resolvedBranchUuid = "";
  let resolvedBranchName = "";

  if (rawBranchInput === "30cbc832-cff7-4e51-b566-2c4aa74aa0bc") {
    rawBranchInput = "7f258702-b58d-4e7c-b08f-710c359250aa";
  }

  if (isUuid(rawBranchInput)) {
    resolvedBranchUuid = rawBranchInput;
  }

  const lowerInput = String(rawBranchInput).toLowerCase();
  if (
    lowerInput.includes("v-tech") ||
    lowerInput.includes("vtech") ||
    lowerInput === "vg3" ||
    lowerInput === "7f258702-b58d-4e7c-b08f-710c359250aa"
  ) {
    resolvedBranchUuid = "7f258702-b58d-4e7c-b08f-710c359250aa";
    resolvedBranchName = "V-TECH SOLUTIONS";
  } else {
    const matchedBranch = allBranches.find(
      (b: any) =>
        b.id === rawBranchInput ||
        b.name?.toLowerCase().trim() === String(rawBranchInput).toLowerCase().trim() ||
        b.name?.toLowerCase().includes(String(rawBranchInput).toLowerCase()),
    );

    if (matchedBranch) {
      if (isUuid(matchedBranch.id)) resolvedBranchUuid = matchedBranch.id;
      resolvedBranchName = matchedBranch.name;
    }

    if (!resolvedBranchName && rawBranchInput && !isUuid(rawBranchInput)) {
      resolvedBranchName = rawBranchInput;
    }
    if (!resolvedBranchName) {
      resolvedBranchName =
        currentUser?.branchName ||
        (typeof currentUser?.branch === "string"
          ? currentUser?.branch
          : currentUser?.branch?.name) ||
        "V-TECH SOLUTIONS";
    }
    if (!resolvedBranchUuid) {
      resolvedBranchUuid = currentUser?.branchId || "7f258702-b58d-4e7c-b08f-710c359250aa";
    }
  }

  const firstName = savedUser.firstName || savedUser.name?.split(" ")[0] || "New";
  const lastName = savedUser.lastName || savedUser.name?.split(" ").slice(1).join(" ") || "User";
  const employeeCode = savedUser.employeeId || savedUser.employeeCode || `EMP${Date.now()}`;
  const canonicalRole = matchedTemplateName || selectedRoleTemplate;

  const payload: any = {
    ...(isUuid(currentUser?.organizationId) ? { organizationId: currentUser.organizationId } : {}),
    branchId: resolvedBranchUuid,
    ...(isUuid(permTemplateId) ? { permissionTemplateId: permTemplateId } : {}),
    employeeCode,
    firstName,
    lastName,
    mobile: savedUser.mobile || "9999999999",
    email: savedUser.email,
    designation: canonicalRole,
    joiningDate: savedUser.joiningDate || new Date().toISOString().split("T")[0],
    status: savedUser.status === "Active" || savedUser.status === "ACTIVE" ? "ACTIVE" : "INACTIVE",
    profilePhoto: savedUser.profilePhoto || null,
    customPermissions: savedUser.customPermissions === undefined ? undefined : savedUser.customPermissions,
    name: `${firstName} ${lastName}`.trim(),
    username: savedUser.username || savedUser.email,
    role: canonicalRole,
    roleTemplate: canonicalRole,
    branch: resolvedBranchName,
  };

  if (savedUser.password && savedUser.password.trim() !== "") {
    payload.password = savedUser.password;
  } else if (!isEdit) {
    payload.password = "Password@123";
  }

  let targetBackendId: string | null = null;
  if (isEdit && userToEdit?.id) {
    if (isUuid(userToEdit.id)) {
      targetBackendId = userToEdit.id;
    } else if (savedUser.email) {
      try {
        const searchRes = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users?search=${encodeURIComponent(savedUser.email)}`,
          { headers: authHeaders },
        ).catch(() => null);
        if (searchRes && searchRes.ok) {
          const searchData = await searchRes.json().catch(() => null);
          if (searchData?.success && searchData.data?.items?.length > 0) {
            const found = searchData.data.items.find(
              (u: any) => u.email?.toLowerCase() === savedUser.email.toLowerCase(),
            );
            if (found && isUuid(found.id)) targetBackendId = found.id;
          }
        }
      } catch (e) {
        console.warn("Could not find backend user UUID for email:", savedUser.email);
      }
    }
  }

  const url =
    isEdit && targetBackendId
      ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/${targetBackendId}`
      : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users`;
  const method = isEdit && targetBackendId ? "PUT" : "POST";

  const userIdToKeep = savedUser.id || userToEdit?.id || `usr-${Date.now()}`;
  const newUserRecord: any = {
    id: userIdToKeep,
    employeeId: employeeCode,
    name: `${firstName} ${lastName}`.trim(),
    email: savedUser.email,
    mobile: savedUser.mobile,
    username: savedUser.username || savedUser.email,
    designation: canonicalRole,
    roleTemplate: canonicalRole,
    role: canonicalRole,
    branch: resolvedBranchName || savedUser.branch || "V-TECH SOLUTIONS",
    branchId: resolvedBranchUuid,
    permissionTemplateId: permTemplateId || null,
    status: savedUser.status || "Active",
    lastLogin: userToEdit?.lastLogin || "Never",
    customPermissions:
      savedUser.customPermissions === undefined ? undefined : savedUser.customPermissions,
  };

  try {
    let res = await fetch(url, {
      method,
      headers: authHeaders,
      body: JSON.stringify(payload),
    });

    if (!res.ok && res.status === 404 && method === "PUT") {
      res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(payload),
      });

      if (!res.ok && res.status === 409 && savedUser.email) {
        const searchRes = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users?search=${encodeURIComponent(savedUser.email)}`,
          { headers: authHeaders },
        ).catch(() => null);
        if (searchRes && searchRes.ok) {
          const searchData = await searchRes.json().catch(() => null);
          const foundDbUser = searchData?.data?.items?.find(
            (u: any) => u.email?.toLowerCase() === savedUser.email?.toLowerCase(),
          );
          if (foundDbUser?.id) {
            res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/${foundDbUser.id}`, {
              method: "PUT",
              headers: authHeaders,
              body: JSON.stringify(payload),
            });
          }
        }
      }
    }

    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      const errMsg = Array.isArray(errJson?.message)
        ? errJson.message.join(", ")
        : errJson?.message || `Failed to ${isEdit ? "update" : "create"} user (HTTP ${res.status})`;
      toast.error(errMsg);
      return { success: false, isEdit };
    }

    const data = await res.json().catch(() => null);
    if (data?.success && data?.data) {
      const dbUser = data.data;
      if (dbUser.id) newUserRecord.id = dbUser.id;
      if ("permissionTemplateId" in dbUser) {
        newUserRecord.permissionTemplateId = dbUser.permissionTemplateId;
      }
      if ("permissionTemplate" in dbUser) {
        newUserRecord.permissionTemplate = dbUser.permissionTemplate;
      }
      if ("designation" in dbUser && dbUser.designation) {
        newUserRecord.designation = dbUser.designation;
      }
      const serverRole = dbUser.permissionTemplate?.name || dbUser.designation || canonicalRole;
      newUserRecord.roleTemplate = serverRole;
      newUserRecord.role = serverRole;
      if ("customPermissions" in dbUser) {
        newUserRecord.customPermissions = dbUser.customPermissions;
      }
    }
  } catch (err: any) {
    if (token) {
      console.error("Error saving user to backend:", err);
      toast.error("Unable to reach backend server while saving user.");
      return { success: false, isEdit };
    }
    console.warn("Offline mode — saving user locally:", err);
  }

  if (typeof window !== "undefined") {
    try {
      if (newUserRecord.customPermissions === null) {
        localStorage.removeItem(`user_perms_${newUserRecord.id}`);
        if (newUserRecord.email) {
          localStorage.removeItem(`user_perms_${newUserRecord.email.toLowerCase()}`);
        }
      }
      const existing = JSON.parse(localStorage.getItem("system_created_users") || "[]");
      const filtered = existing.filter(
        (u: any) =>
          u.id !== newUserRecord.id &&
          (!newUserRecord.email || u.email?.toLowerCase() !== newUserRecord.email.toLowerCase()),
      );
      localStorage.setItem("system_created_users", JSON.stringify([newUserRecord, ...filtered]));
      window.dispatchEvent(new Event("system_users_updated"));
      window.dispatchEvent(new Event("users_updated"));
      window.dispatchEvent(new Event("user_permissions_updated"));
      window.dispatchEvent(new Event("permission_templates_updated"));
    } catch (e) {
      console.error("Failed to save user to localStorage:", e);
    }
  }

  storeState.addNotification({
    title: isEdit
      ? `User Account Updated: ${newUserRecord.email}`
      : `User Account Created: ${newUserRecord.email}`,
    message: isEdit
      ? `Account details for ${newUserRecord.name} (${newUserRecord.roleTemplate}) have been updated.`
      : `Account for ${newUserRecord.name} (${newUserRecord.roleTemplate}) created under ${newUserRecord.branch}. Login credentials sent to user.`,
    priority: "high",
  });

  storeState.updateUserPermissionsAndRole(newUserRecord);
  if (
    currentUser &&
    (currentUser.id === newUserRecord.id ||
      (currentUser.email &&
        newUserRecord.email &&
        currentUser.email.toLowerCase() === newUserRecord.email.toLowerCase()))
  ) {
    storeState.refreshSessionPermissions();
  }
  storeState.fetchAndSyncBranches();

  return { success: true, userRecord: newUserRecord, isEdit };
}
