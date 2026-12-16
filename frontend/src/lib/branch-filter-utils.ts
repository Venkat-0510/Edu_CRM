/**
 * Enterprise Branch Filter & Resolution Utilities
 * Ensures consistent, cross-module branch resolution and filtering across Super Admin and workspaces.
 */

export interface SystemBranchRef {
  id: string;
  name: string;
  code?: string;
  aliases?: string[];
}

/**
 * Standard known branches with aliases and codes for fallback and fast matching.
 */
export const KNOWN_BRANCH_CATALOG: SystemBranchRef[] = [
  {
    id: "7f258702-b58d-4e7c-b08f-710c359250aa",
    name: "V-TECH SOLUTIONS (VG3)",
    code: "VG3",
    aliases: ["v-tech solutions", "vtech solutions", "v-tech", "vtech", "vg3", "branch-vtech", "v tech"]
  },
  {
    id: "5ef73fc7-4c86-497a-a1db-e0b3574ec6c6",
    name: "VVFGC (VG1)",
    code: "VG1",
    aliases: ["vvfgc", "vvfgc (vg1)", "vg1", "branch-vvfgc", "vidyavahini first grade college"]
  },
  {
    id: "d4c55123-12d7-4823-84a0-62e4aef67a31",
    name: "VSFGC (VG2)",
    code: "VG2",
    aliases: ["vsfgc", "vsfgc (vg2)", "vg2", "branch-vsfgc", "9522bca4-e788-4dfb-bee9-932b37f62570"]
  },
  {
    id: "branch-bengaluru-hq",
    name: "V-TECH Head Office",
    code: "VG3",
    aliases: ["bengaluru hq", "head office", "hq", "bangalore hq"]
  },
  {
    id: "branch-mysuru-campus",
    name: "Mysuru Campus",
    code: "MYS-01",
    aliases: ["mysore", "mysuru", "mysore campus", "mysuru campus", "mys-01"]
  },
  {
    id: "branch-mangaluru-campus",
    name: "Coastal Mangaluru Campus",
    code: "MNG-02",
    aliases: ["mangalore", "mangaluru", "mangalore campus", "mng-02", "coastal mangaluru"]
  }
];

/**
 * Reads all active branches from localStorage and store.
 */
export function getAllSystemBranches(): SystemBranchRef[] {
  const result: SystemBranchRef[] = [...KNOWN_BRANCH_CATALOG];
  const seenIds = new Set(result.map((b) => b.id.toLowerCase()));
  const seenNames = new Set(result.map((b) => b.name.toLowerCase()));

  if (typeof window !== "undefined") {
    try {
      const localStr = localStorage.getItem("system_branches_list");
      if (localStr) {
        const parsed = JSON.parse(localStr);
        if (Array.isArray(parsed)) {
          parsed.forEach((b: any) => {
            const id = (b.id || "").toLowerCase();
            const name = b.code ? `${b.name} (${b.code})` : b.name;
            const nameLower = (name || "").toLowerCase();
            if (id && !seenIds.has(id) && !seenNames.has(nameLower)) {
              seenIds.add(id);
              seenNames.add(nameLower);
              result.push({
                id: b.id,
                name: name,
                code: b.code,
                aliases: [b.name?.toLowerCase(), b.code?.toLowerCase()].filter(Boolean)
              });
            }
          });
        }
      }
    } catch (e) {}
  }

  return result;
}

/**
 * Resolves any branch ID, UUID, code, or abbreviation into a clean, human-readable Branch Name.
 * E.g. "7f258702-b58d-..." -> "V-TECH SOLUTIONS (VG3)"
 * E.g. "branch-all" -> "All Branches"
 */
export function resolveBranchName(branchIdOrName?: string | null): string {
  if (!branchIdOrName) return "All Branches";
  const str = branchIdOrName.trim();
  const lower = str.toLowerCase();

  if (
    lower === "all" ||
    lower === "all branches" ||
    lower === "branch-all" ||
    lower === "" ||
    lower === "null" ||
    lower === "undefined"
  ) {
    return "All Branches";
  }

  const allBranches = getAllSystemBranches();

  // 1. Check exact ID match
  const matchById = allBranches.find((b) => b.id.toLowerCase() === lower);
  if (matchById) return matchById.name;

  // 2. Check exact Code match
  const matchByCode = allBranches.find((b) => b.code && b.code.toLowerCase() === lower);
  if (matchByCode) return matchByCode.name;

  // 3. Check exact Name match
  const matchByName = allBranches.find((b) => b.name.toLowerCase() === lower);
  if (matchByName) return matchByName.name;

  // 4. Check aliases
  const matchByAlias = allBranches.find((b) => b.aliases && b.aliases.some((a) => a === lower || lower.includes(a)));
  if (matchByAlias) return matchByAlias.name;

  // Fallback to original string if not matched
  return str;
}

/**
 * Universal multi-factor branch matcher.
 * Tests if a given item (Lead, Student, Admission, Payment, etc.) matches the currently active branch filter.
 * 
 * @param itemBranch - The branch name, code, or identifier on the record (e.g. "V-TECH SOLUTIONS", "VSFGC")
 * @param filterValue - The filter selected in header or dropdown (e.g. "All Branches", "7f258702-...", "V-TECH SOLUTIONS")
 * @param itemBranchId - Optional explicit branchId on the record
 */
export function matchBranchFilter(
  itemBranch: string | undefined | null,
  filterValue: string | undefined | null,
  itemBranchId?: string | null
): boolean {
  // If no filter or All Branches, everything matches
  if (
    !filterValue ||
    filterValue === "All Branches" ||
    filterValue === "All" ||
    filterValue === "branch-all" ||
    filterValue === "all"
  ) {
    return true;
  }

  // If item has no branch at all, it cannot match a specific branch filter
  if (!itemBranch && !itemBranchId) {
    return false;
  }

  const targetFilterNorm = filterValue.toLowerCase().trim();
  const resolvedTargetName = resolveBranchName(filterValue).toLowerCase().trim();

  const itemBranchNorm = (itemBranch || "").toLowerCase().trim();
  const itemBranchIdNorm = (itemBranchId || "").toLowerCase().trim();
  const resolvedItemName = resolveBranchName(itemBranch || itemBranchId).toLowerCase().trim();

  // 1. Direct equality checks
  if (itemBranchNorm === targetFilterNorm || resolvedItemName === resolvedTargetName) {
    return true;
  }
  if (itemBranchIdNorm && (itemBranchIdNorm === targetFilterNorm || itemBranchIdNorm === resolvedTargetName)) {
    return true;
  }

  // 2. Normalization stripping "branch", punctuation, and parentheses
  const cleanItem = itemBranchNorm.replace(/branch/g, "").replace(/[^a-z0-9]/g, "").trim();
  const cleanTarget = targetFilterNorm.replace(/branch/g, "").replace(/[^a-z0-9]/g, "").trim();
  const cleanResolvedTarget = resolvedTargetName.replace(/branch/g, "").replace(/[^a-z0-9]/g, "").trim();

  if (cleanItem && (cleanItem === cleanTarget || cleanItem === cleanResolvedTarget)) {
    return true;
  }

  // 3. Known Catalog & Alias Group Matching
  const allBranches = getAllSystemBranches();
  const targetCatalogEntry = allBranches.find(
    (b) =>
      b.id.toLowerCase() === targetFilterNorm ||
      b.name.toLowerCase() === targetFilterNorm ||
      b.name.toLowerCase() === resolvedTargetName ||
      (b.code && b.code.toLowerCase() === targetFilterNorm)
  );

  if (targetCatalogEntry) {
    // Check if item matches target ID or code
    if (itemBranchIdNorm && targetCatalogEntry.id.toLowerCase() === itemBranchIdNorm) {
      return true;
    }
    if (targetCatalogEntry.code && cleanItem.includes(targetCatalogEntry.code.toLowerCase())) {
      return true;
    }
    // Check if item contains any of target aliases
    if (targetCatalogEntry.aliases) {
      for (const alias of targetCatalogEntry.aliases) {
        const cleanAlias = alias.replace(/[^a-z0-9]/g, "");
        if (cleanItem.includes(cleanAlias) || cleanAlias.includes(cleanItem)) {
          return true;
        }
      }
    }
  }

  // 4. Substring containment
  if (cleanItem.length >= 3 && cleanResolvedTarget.length >= 3) {
    if (cleanItem.includes(cleanResolvedTarget) || cleanResolvedTarget.includes(cleanItem)) {
      return true;
    }
  }

  return false;
}
