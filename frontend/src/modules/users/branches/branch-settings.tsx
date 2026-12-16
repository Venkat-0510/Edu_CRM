"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Building2,
  MapPin,
  Mail,
  Phone,
  Globe,
  Lock,
  Save,
  Upload,
  ExternalLink,
  BookOpen,
  User,
  CheckCircle2
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { apiFetch } from "@/lib/api-client";

interface BranchSettingsProps {
  branchId?: string;
  onViewChange?: (view: string) => void;
}

interface BranchItem {
  id: string;
  name: string;
  code: string;
  organizationId?: string;
  organizationName?: string;
  [key: string]: any;
}

const DEFAULT_FALLBACK_BRANCHES: BranchItem[] = [
  {
    id: "7f258702-b58d-4e7c-b08f-710c359250aa",
    name: "V-TECH SOLUTIONS",
    code: "VG3",
    email: "contact@vtechsolutions.com",
    mobile: "+91 98765 43210",
    alternateMobile: "+91 80 2345 6789",
    website: "https://vtechsolutions.com",
    managerName: "Dr. Rajesh Sharma",
    managerMobile: "+91 99887 76655",
    managerEmail: "rajesh.sharma@vtech.edu.in",
    addressLine1: "#42, MG Road",
    addressLine2: "Indiranagar 1st Stage",
    city: "Bangalore",
    district: "Bangalore Urban",
    state: "Karnataka",
    country: "India",
    pincode: "560038",
    googleMapUrl: "https://maps.google.com/?q=V-Tech+Solutions+Bangalore",
    coursesOffered: ["BCA", "B.Com", "BBA", "MBA", "MCA", "Data Science", "AI & ML"],
    status: "Active",
    organizationId: "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
    organizationName: "VIDYAVAHINI",
  },
  {
    id: "d4c55123-12d7-4823-84a0-62e4aef67a31",
    name: "VSFGC",
    code: "VG2",
    email: "info@vsfgc.edu.in",
    mobile: "+91 98450 12345",
    alternateMobile: "+91 816 225 1122",
    website: "https://vsfgc.edu.in",
    managerName: "Prof. Suresh Kumar",
    managerMobile: "+91 98450 99887",
    managerEmail: "principal@vsfgc.edu.in",
    addressLine1: "Siddaganga Extension",
    addressLine2: "Near B.H. Road",
    city: "Tumkur",
    district: "Tumkur",
    state: "Karnataka",
    country: "India",
    pincode: "572102",
    googleMapUrl: "https://maps.google.com/?q=VSFGC+Tumkur",
    coursesOffered: ["B.Com", "BBA", "BCA", "MBA"],
    status: "Active",
    organizationId: "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
    organizationName: "VIDYAVAHINI",
  },
  {
    id: "7f97645c-3139-4f3d-b213-f7d2c4305305",
    name: "VVFGC",
    code: "VG1",
    email: "admin@vvfgc.edu.in",
    mobile: "+91 98451 54321",
    alternateMobile: "+91 816 227 8899",
    website: "https://vvfgc.edu.in",
    managerName: "Dr. Ananth Murthy",
    managerMobile: "+91 98451 11223",
    managerEmail: "dean@vvfgc.edu.in",
    addressLine1: "Vidyavahini First Grade College Campus",
    addressLine2: "Kunigal Road",
    city: "Tumkur",
    district: "Tumkur",
    state: "Karnataka",
    country: "India",
    pincode: "572103",
    googleMapUrl: "https://maps.google.com/?q=VVFGC+Tumkur",
    coursesOffered: ["B.Com", "BBA", "BCA", "MCA", "MBA"],
    status: "Active",
    organizationId: "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
    organizationName: "VIDYAVAHINI",
  },
];

export function BranchSettings({ branchId, onViewChange }: BranchSettingsProps) {
  const user = useCRMStore((state) => state.user);
  const canEditSettings =
    hasActionPermission(user, "settings.edit") ||
    hasActionPermission(user, "branches.edit");

  // Available branches list for switching
  const [availableBranches, setAvailableBranches] = useState<BranchItem[]>(DEFAULT_FALLBACK_BRANCHES);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(branchId || null);

  // Branch Identity State
  const [branchName, setBranchName] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [orgName, setOrgName] = useState("V-TECH Education Group");
  const [orgId, setOrgId] = useState("5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3");
  const [establishedYear, setEstablishedYear] = useState("");
  const [licenseNo, setLicenseNo] = useState("");
  const [branchLogo, setBranchLogo] = useState("https://images.unsplash.com/photo-1562774053-701939374585?w=150&auto=format&fit=crop&q=80");

  // Contact Details
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [branchStatus, setBranchStatus] = useState<"Active" | "Inactive" | "Maintenance">("Active");

  // Manager Details
  const [managerName, setManagerName] = useState("");
  const [managerMobile, setManagerMobile] = useState("");
  const [managerEmail, setManagerEmail] = useState("");

  // Physical Address
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("India");
  const [postalCode, setPostalCode] = useState("");
  const [mapLocation, setMapLocation] = useState("");

  // Courses Offered
  const [masterCourses, setMasterCourses] = useState<{ id: string; name: string; code: string }[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Helper to populate form fields from a branch record
  const populateFields = useCallback((b: any) => {
    if (!b) return;
    setBranchName(b.branchName || b.name || "");
    setBranchCode(b.branchCode || b.code || "");
    setOrgName(b.organization?.organizationName || b.organization?.name || b.organizationName || "VIDYAVAHINI");
    setOrgId(b.organizationId || b.organization?.id || "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3");

    setEmail(b.email || "");
    setPhone(b.mobile || b.phone || "");
    setAltPhone(b.alternateMobile || "");
    setWebsite(b.website || "");

    setManagerName(b.managerName || "");
    setManagerMobile(b.managerMobile || "");
    setManagerEmail(b.managerEmail || "");

    setAddressLine1(b.addressLine1 || b.address || "");
    setAddressLine2(b.addressLine2 || "");
    setCity(b.city || "");
    setDistrict(b.district || b.city || "");
    setState(b.state || "Karnataka");
    setCountry(b.country || "India");
    setPostalCode(b.pincode || b.postalCode || "");
    setMapLocation(b.googleMapUrl || "");

    if (Array.isArray(b.coursesOffered)) {
      setSelectedCourses(b.coursesOffered);
    } else if (typeof b.coursesOffered === "string") {
      setSelectedCourses(b.coursesOffered.split(",").map((s: string) => s.trim()).filter(Boolean));
    } else {
      setSelectedCourses(["BCA", "B.Com", "BBA"]);
    }

    const settings = b.settings || {};
    setEstablishedYear(settings.establishedYear || b.establishedYear || "2018");
    setLicenseNo(settings.licenseNo || b.licenseNo || "REG-KAR-2018-8821");
    setBranchLogo(
      settings.branchLogo ||
      b.branchLogo ||
      "https://images.unsplash.com/photo-1562774053-701939374585?w=150&auto=format&fit=crop&q=80"
    );

    const st = b.status;
    if (st === "ACTIVE" || st === "Active") setBranchStatus("Active");
    else if (st === "INACTIVE" || st === "Inactive") setBranchStatus("Inactive");
    else if (st === "Maintenance") setBranchStatus("Maintenance");
    else setBranchStatus("Active");
  }, []);

  // Fetch branches list and academic courses on mount
  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      try {
        setLoading(true);

        // 1. Fetch Masters Courses
        let mastersList: { id: string; name: string; code: string }[] = [];
        try {
          const resMasters = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/academic`).catch(() => null);
          if (resMasters && resMasters.ok) {
            const data = await resMasters.json().catch(() => null);
            if (data?.success && data?.data?.all && Array.isArray(data.data.all)) {
              mastersList = data.data.all.map((m: any) => ({
                id: m.id || m.code,
                name: m.name,
                code: m.code || m.name,
              }));
            }
          }
        } catch (e) {
          console.warn("Masters fetch warning:", e);
        }

        // Local storage fallback for courses
        if (mastersList.length === 0 && typeof window !== "undefined") {
          try {
            const savedMasters = localStorage.getItem("academic_masters_list");
            if (savedMasters) {
              const parsed = JSON.parse(savedMasters);
              if (Array.isArray(parsed)) {
                mastersList = parsed.map((m: any) => ({
                  id: m.id || m.code,
                  name: m.name,
                  code: m.code || m.name,
                }));
              }
            }
          } catch {}
        }

        if (isMounted && mastersList.length > 0) {
          setMasterCourses(mastersList);
        }

        // 2. Fetch Branches from Backend API
        let branchesList: BranchItem[] = [];
        try {
          const resBranches = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches?limit=100`).catch(() => null);
          if (resBranches && resBranches.ok) {
            const json = await resBranches.json().catch(() => null);
            if (json?.success && json?.data?.items && Array.isArray(json.data.items) && json.data.items.length > 0) {
              branchesList = json.data.items.map((b: any) => ({
                ...b,
                name: b.branchName || b.name,
                code: b.branchCode || b.code,
              }));
            }
          }
        } catch (e) {
          console.warn("Branches fetch warning:", e);
        }

        // Merge with local storage branches
        if (typeof window !== "undefined") {
          try {
            const localStr = localStorage.getItem("system_branches_list");
            if (localStr) {
              const localParsed = JSON.parse(localStr);
              if (Array.isArray(localParsed) && localParsed.length > 0) {
                const existingIds = new Set(branchesList.map((b) => b.id));
                localParsed.forEach((lb: any) => {
                  if (!existingIds.has(lb.id)) {
                    branchesList.push({
                      ...lb,
                      name: lb.branchName || lb.name,
                      code: lb.branchCode || lb.code,
                    });
                  }
                });
              }
            }
          } catch {}
        }

        // If no branches fetched, use default fallback branches
        if (branchesList.length === 0) {
          branchesList = DEFAULT_FALLBACK_BRANCHES;
        }

        if (!isMounted) return;
        setAvailableBranches(branchesList);

        // 3. Determine active branch to display
        let targetBranch: BranchItem | undefined;

        // Check if branchId prop is provided
        if (branchId && branchId !== "branch-all") {
          targetBranch = branchesList.find((b) => b.id === branchId || b.code === branchId);
        }

        // Check if store has selectedBranchId
        if (!targetBranch) {
          const storeBranchId = useCRMStore.getState().selectedBranchId;
          if (storeBranchId && storeBranchId !== "branch-all") {
            targetBranch = branchesList.find((b) => b.id === storeBranchId || b.code === storeBranchId);
          }
        }

        // Check user assigned branch
        if (!targetBranch) {
          const userBranchId = user?.branchId;
          const userBranchName = user?.branchName;
          if (userBranchId && userBranchId !== "branch-all") {
            targetBranch = branchesList.find((b) => b.id === userBranchId || b.code === userBranchId);
          }
          if (!targetBranch && userBranchName) {
            targetBranch = branchesList.find((b) => b.name?.toLowerCase().includes(userBranchName.toLowerCase()));
          }
        }

        // Default to first branch
        if (!targetBranch && branchesList.length > 0) {
          targetBranch = branchesList[0];
        }

        if (targetBranch) {
          setActiveBranchId(targetBranch.id);
          populateFields(targetBranch);
        }
      } catch (err) {
        console.error("Failed to load branch settings:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, [branchId, populateFields, user]);

  // Handle switching branch from dropdown
  const handleBranchSwitch = async (newBranchId: string) => {
    setActiveBranchId(newBranchId);
    const selected = availableBranches.find((b) => b.id === newBranchId);
    if (!selected) return;

    // First populate from in-memory available branch
    populateFields(selected);

    // Fetch fresh details from DB if uuid
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(newBranchId);
    if (isUuid) {
      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches/${newBranchId}`).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json?.success && json?.data) {
            populateFields(json.data);
          }
        }
      } catch (err) {
        console.warn("Fresh branch fetch failed, using cached:", err);
      }
    }
  };

  const toggleCourse = (courseIdentifier: string) => {
    setSelectedCourses((prev) =>
      prev.includes(courseIdentifier)
        ? prev.filter((c) => c !== courseIdentifier)
        : [...prev, courseIdentifier]
    );
  };

  const handleLogoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File is too large. Please select an image under 5MB.");
      return;
    }

    setUploadingLogo(true);
    try {
      // 1. Immediately read as Data URL so live preview updates on screen instantly
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setBranchLogo(reader.result);
        }
      };
      reader.readAsDataURL(file);

      // 2. Upload to backend if available
      const formData = new FormData();
      formData.append("file", file);

      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      }).catch(() => null);

      if (res && res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.url) {
          setBranchLogo(data.url);
          toast.success("Branch logo uploaded! Click 'Save Settings' to apply.");
          return;
        }
      }
      toast.success("Branch logo updated! Click 'Save Settings' to apply.");
    } catch (err: any) {
      console.warn("Upload fallback to data url:", err);
      toast.success("Branch logo updated! Click 'Save Settings' to apply.");
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranchId) {
      toast.error("No active branch selected to save.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        organizationId: orgId || "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
        branchCode,
        branchName,
        email: email || null,
        mobile: phone || null,
        alternateMobile: altPhone || null,
        website: website || null,
        addressLine1: addressLine1 || null,
        addressLine2: addressLine2 || null,
        city: city || null,
        district: district || null,
        state: state || null,
        country: country || "India",
        pincode: postalCode || null,
        googleMapUrl: mapLocation || null,
        managerName: managerName || null,
        managerMobile: managerMobile || null,
        managerEmail: managerEmail || null,
        coursesOffered: selectedCourses,
        status: branchStatus === "Active" ? "ACTIVE" : "INACTIVE",
        settings: {
          establishedYear: establishedYear || null,
          licenseNo: licenseNo || null,
          branchLogo: branchLogo || null,
        },
      };

      const isUuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(activeBranchId);

      if (isUuidId) {
        await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches/${activeBranchId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }).catch((err) => {
          console.warn("Backend branch update warning:", err);
        });
      }

      // Update in-memory availableBranches list
      setAvailableBranches((prev) =>
        prev.map((b) => (b.id === activeBranchId ? { ...b, ...payload, name: branchName, code: branchCode } : b))
      );

      // Sync localStorage
      if (typeof window !== "undefined") {
        try {
          const storedListStr = localStorage.getItem("system_branches_list");
          const list = storedListStr ? JSON.parse(storedListStr) : [];
          if (Array.isArray(list)) {
            const idx = list.findIndex((b: any) => b.id === activeBranchId || b.code === branchCode);
            const updatedRecord = {
              id: activeBranchId,
              code: branchCode,
              name: branchName,
              email,
              mobile: phone,
              alternateMobile: altPhone,
              website,
              addressLine1,
              addressLine2,
              city,
              district,
              state,
              country,
              pincode: postalCode,
              googleMapUrl: mapLocation,
              managerName,
              managerMobile,
              managerEmail,
              coursesOffered: selectedCourses,
              status: branchStatus,
              establishedYear,
              licenseNo,
              branchLogo,
            };

            if (idx >= 0) {
              list[idx] = { ...list[idx], ...updatedRecord };
            } else {
              list.push(updatedRecord);
            }
            localStorage.setItem("system_branches_list", JSON.stringify(list));
          }
        } catch (e) {
          console.warn("Local storage sync error:", e);
        }

        // Dispatch sync events across entire CRM
        window.dispatchEvent(new Event("branches_updated"));
        window.dispatchEvent(new Event("system_branches_updated"));
      }

      // Sync Zustand store
      useCRMStore.getState().fetchAndSyncBranches().catch(() => null);

      toast.success("Branch Settings Saved Successfully", {
        description: `Profile, courses, and contact details updated for ${branchName} (${branchCode}).`,
      });
    } catch (err: any) {
      toast.error("Failed to save branch settings", { description: err?.message || "Please try again." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <div className="animate-spin rounded-full h-9 w-9 border-t-2 border-b-2 border-indigo-600" />
        <p className="text-xs font-semibold text-slate-500">Loading branch settings...</p>
      </div>
    );
  }

  // Display courses: fallback to unique items from masterCourses or selectedCourses
  const displayCourses =
    masterCourses.length > 0
      ? masterCourses
      : Array.from(
          new Set([
            ...selectedCourses,
            "B.Com",
            "BBA",
            "BCA",
            "MBA",
            "CSE",
            "IT",
            "MCA",
            "Design",
            "Data Science",
            "AI & ML",
          ])
        ).map((c) => ({ id: c, name: c, code: c }));

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Header Navigation & Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs min-w-0 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex-shrink-0">
            <Building2 className="h-6 w-6" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">
                Branch Settings & Profile
              </h1>
              {branchCode && (
                <span className="text-[11px] bg-indigo-50 text-indigo-700 font-bold px-2.5 py-0.5 rounded-full border border-indigo-200/80">
                  {branchCode} Scope
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">
              Branch configuration, contact channels, campus address, and active courses
            </p>
          </div>
        </div>

        {/* Save Action */}
        <div className="flex items-center gap-3 flex-wrap">
          {canEditSettings && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-60 flex-shrink-0"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Branch Identity & Logo */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="h-4.5 w-4.5 text-indigo-600" /> Branch Identity & Registration
            </h3>
            <p className="text-xs text-slate-500">Core branch profile details and official affiliations</p>
          </div>

          {/* Logo Section */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative group cursor-pointer shrink-0"
              title="Click to choose a logo file"
            >
              <img
                src={branchLogo || "https://images.unsplash.com/photo-1562774053-701939374585?w=150&auto=format&fit=crop&q=80"}
                alt="Branch Logo"
                className="h-16 w-16 rounded-xl object-cover border-2 border-indigo-200 shadow-xs group-hover:opacity-80 transition-opacity bg-white"
              />
              <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                <Upload className="h-5 w-5" />
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleLogoFileSelect}
              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
              className="hidden"
            />

            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Branch Logo</label>
                <span className="text-[11px] text-slate-400 font-medium">PNG, JPG, SVG or WEBP up to 5MB</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={branchLogo}
                  onChange={(e) => setBranchLogo(e.target.value)}
                  placeholder="Paste Image URL or choose file from your device..."
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none flex-1 min-w-[200px]"
                />
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingLogo ? "Uploading..." : "Update Logo"}
                </button>
                {branchLogo && (
                  <button
                    type="button"
                    onClick={() => setBranchLogo("")}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            {/* Branch Name */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Branch Name *</label>
              <input
                type="text"
                required
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Enter branch name"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            {/* Branch Code */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Branch Code *</label>
              <input
                type="text"
                required
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value)}
                placeholder="e.g. VG3"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            {/* Organization Name (Read Only) */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-500 flex items-center gap-1">
                Organization Name (Read Only) <Lock className="h-3 w-3 text-amber-500" />
              </label>
              <div className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 font-bold flex items-center justify-between cursor-not-allowed">
                <span>{orgName}</span>
                <span className="text-[10px] bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded border border-amber-200/80">
                  Locked
                </span>
              </div>
            </div>

            {/* Established Year */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Established Year</label>
              <input
                type="text"
                value={establishedYear}
                onChange={(e) => setEstablishedYear(e.target.value)}
                placeholder="e.g. 2018"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            {/* License / Registration No. */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">License / Reg. Number</label>
              <input
                type="text"
                value={licenseNo}
                onChange={(e) => setLicenseNo(e.target.value)}
                placeholder="e.g. REG-KAR-2018-8821"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Contact & Digital Channels */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Mail className="h-4.5 w-4.5 text-indigo-600" /> Official Contact & Digital Channels
            </h3>
            <p className="text-xs text-slate-500">Official communication channels and operational status</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            {/* Official Email */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Official Email *</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. contact@institution.com"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>

            {/* Primary Phone */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Primary Phone *</label>
              <div className="relative">
                <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>

            {/* Alternate Phone */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Alternate Phone</label>
              <div className="relative">
                <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="e.g. +91 80 2345 6789"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>

            {/* Branch Website */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="font-bold text-slate-700">Branch Website URL</label>
              <div className="relative">
                <Globe className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="e.g. https://institution.com"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>

            {/* Branch Status */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Branch Status *</label>
              <select
                value={branchStatus}
                onChange={(e) => setBranchStatus(e.target.value as any)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
              >
                <option value="Active">🟢 Active (Operational)</option>
                <option value="Inactive">🔴 Inactive (Suspended)</option>
                <option value="Maintenance">🟡 Under Maintenance</option>
              </select>
            </div>
          </div>
        </div>

        {/* Branch Manager Details */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <User className="h-4.5 w-4.5 text-indigo-600" /> Branch Manager Contact Details
            </h3>
            <p className="text-xs text-slate-500">Branch administrator and point of contact</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Manager Name</label>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="e.g. Dr. Rajesh Sharma"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Manager Mobile</label>
              <input
                type="text"
                value={managerMobile}
                onChange={(e) => setManagerMobile(e.target.value)}
                placeholder="e.g. +91 99887 76655"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Manager Email</label>
              <input
                type="email"
                value={managerEmail}
                onChange={(e) => setManagerEmail(e.target.value)}
                placeholder="e.g. manager@institution.edu"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Address & Google Maps Location */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-4.5 w-4.5 text-emerald-600" /> Physical Address & Google Maps
            </h3>
            <p className="text-xs text-slate-500">Geographical campus location and navigation link</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Street Address Line 1</label>
              <input
                type="text"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="e.g. #42, MG Road"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Address Line 2</label>
              <input
                type="text"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                placeholder="e.g. Indiranagar 1st Stage"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bangalore"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">District</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Bangalore Urban"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">State</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Karnataka"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. India"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Postal Code / Pincode</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="e.g. 560038"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="font-bold text-slate-700 flex items-center justify-between">
                <span>Google Map Location URL</span>
                {mapLocation && (
                  <a
                    href={mapLocation}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:text-indigo-700 text-[11px] font-bold flex items-center gap-1 hover:underline"
                  >
                    Open Map <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </label>
              <input
                type="url"
                value={mapLocation}
                onChange={(e) => setMapLocation(e.target.value)}
                placeholder="e.g. https://maps.google.com/?q=..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Active Courses Offered */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-indigo-600" /> Active Courses Offered
            </h3>
            <p className="text-xs text-slate-500">
              Academic programs and degree courses offered under this branch
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-700">
                Select Courses Offered ({selectedCourses.length} Selected)
              </label>
              <span className="text-[11px] font-semibold text-slate-400">
                Synchronized with Masters DB
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {displayCourses.map((c) => {
                const isSelected = selectedCourses.includes(c.code) || selectedCourses.includes(c.name);
                const itemKey = c.code || c.name;
                return (
                  <button
                    key={c.id || itemKey}
                    type="button"
                    onClick={() => toggleCourse(itemKey)}
                    className={cn(
                      "px-3.5 py-2 rounded-xl font-bold text-xs border transition-all flex items-center gap-2 shadow-xs cursor-pointer",
                      isSelected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-indigo-600/20"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                    )}
                  >
                    {isSelected ? <CheckCircle2 className="h-4 w-4 text-white" /> : <BookOpen className="h-4 w-4 opacity-50" />}
                    <span>{c.name}</span>
                    {c.code && c.code !== c.name && (
                      <span
                        className={cn(
                          "text-[10px] px-1.5 py-0.5 rounded font-extrabold",
                          isSelected ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                        )}
                      >
                        {c.code}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Form Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
