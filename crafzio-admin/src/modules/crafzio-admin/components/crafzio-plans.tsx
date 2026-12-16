"use client";

import React, { useState, useEffect } from "react";
import {
  Layers,
  Plus,
  Check,
  Edit2,
  Trash2,
  Building,
  Users,
  ShieldCheck,
  Zap,
  Sparkles,
  X
} from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders, getAuthToken } from "@/lib/api-client";

export function CrafzioPlans() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);

  const [deletingPlan, setDeletingPlan] = useState<any>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    billingType: "Recurring",
    price: "45000",
    billingCycle: "Annual",
    maxBranches: 5,
    maxUsers: 50,
    maxLeadEntryUsers: 15,
    maxLeads: 25000,
    features: "Lead Management, Telecalling, Admission Wizard, WhatsApp Integration",
  });

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const headers = getAuthHeaders();

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/plans`, { headers }).catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setPlans(json.data);
        }
      }
    } catch (e) {
      console.warn("Fetch plans error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setFormData({
      name: "",
      description: "",
      billingType: "Recurring",
      price: "25000",
      billingCycle: "Annual",
      maxBranches: 3,
      maxUsers: 25,
      maxLeadEntryUsers: 5,
      maxLeads: 10000,
      features: "Lead Management, Follow-ups, Basic Reports",
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (plan: any) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description || "",
      billingType: plan.billingType || "Recurring",
      price: String(plan.price),
      billingCycle: plan.billingCycle || "Annual",
      maxBranches: plan.maxBranches || 5,
      maxUsers: plan.maxUsers || 50,
      maxLeadEntryUsers: plan.maxLeadEntryUsers || 10,
      maxLeads: plan.maxLeads || 10000,
      features: Array.isArray(plan.features) ? plan.features.join(", ") : plan.features || "",
    });
    setIsModalOpen(true);
  };

  const handleOpenDeleteModal = (plan: any) => {
    setDeletingPlan(plan);
    setIsDeleteModalOpen(true);
  };

  const handleDeletePlan = async () => {
    if (!deletingPlan) return;
    try {
      setIsDeleting(true);
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/plans/${deletingPlan.id}`, {
        method: "DELETE",
        headers,
      });

      if (res.ok) {
        toast.success(`Subscription plan '${deletingPlan.name}' deleted successfully!`);
        setIsDeleteModalOpen(false);
        setDeletingPlan(null);
        if (editingPlan?.id === deletingPlan.id) {
          setIsModalOpen(false);
          setEditingPlan(null);
        }
        fetchPlans();
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(errorData.message || "Failed to delete plan");
      }
    } catch (e) {
      toast.error("Error connecting to server");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Please enter Plan Name");
      return;
    }

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const payload = {
        name: formData.name,
        description: formData.description,
        billingType: formData.billingType,
        price: parseFloat(formData.price) || 0,
        billingCycle: formData.billingCycle,
        maxBranches: Number(formData.maxBranches) || 1,
        maxUsers: Number(formData.maxUsers) || 10,
        maxLeadEntryUsers: Number(formData.maxLeadEntryUsers) || 5,
        maxLeads: Number(formData.maxLeads) || 5000,
        features: formData.features.split(",").map((f) => f.trim()).filter(Boolean),
      };

      const url = editingPlan
        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/plans/${editingPlan.id}`
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/plans`;
      const method = editingPlan ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(`Plan '${formData.name}' ${editingPlan ? "updated" : "created"} successfully!`);
        setIsModalOpen(false);
        fetchPlans();
      } else {
        toast.error("Failed to save plan");
      }
    } catch (e) {
      toast.error("Error connecting to server");
    }
  };

  return (
    <div className="space-y-6 bg-[#f8f9fc]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">SaaS Subscription Plans</h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Configure database subscription plans, feature packages, branch quotas, and user limits.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Create Subscription Plan</span>
        </button>
      </div>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 py-16 text-center text-slate-400 font-bold">
            Loading database subscription plans...
          </div>
        ) : (
          plans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
                      {plan.name}
                    </span>
                    <h3 className="text-xl font-extrabold text-slate-900 mt-2">{plan.name}</h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenEditModal(plan)}
                      title="Edit Plan"
                      className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleOpenDeleteModal(plan)}
                      title="Delete Plan"
                      className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-3xl font-black text-slate-900">
                    ₹{Number(plan.price).toLocaleString("en-IN")}
                    <span className="text-xs font-semibold text-slate-400">/{plan.billingCycle?.toLowerCase() || "year"}</span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">{plan.description}</p>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Max Branches:</span>
                    <span className="font-extrabold text-slate-800">{plan.maxBranches}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Max System Users:</span>
                    <span className="font-extrabold text-slate-800">{plan.maxUsers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Lead Entry Users:</span>
                    <span className="font-extrabold text-slate-800">{plan.maxLeadEntryUsers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Maximum Leads:</span>
                    <span className="font-extrabold text-slate-800">{Number(plan.maxLeads).toLocaleString()}</span>
                  </div>
                </div>

                {/* Features List */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Included Features</span>
                  <div className="space-y-1.5 text-xs text-slate-600 font-medium">
                    {(Array.isArray(plan.features) ? plan.features : []).map((feat: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => handleOpenEditModal(plan)}
                  className="flex-1 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Edit Plan Details
                </button>
                <button
                  onClick={() => handleOpenDeleteModal(plan)}
                  title="Delete Plan"
                  className="p-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Plan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-100">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {editingPlan ? "Edit Subscription Plan" : "Create Subscription Plan"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Plan Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Professional"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Description</label>
                  <input
                    type="text"
                    placeholder="Brief summary of plan audience"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Max Branches</label>
                  <input
                    type="number"
                    value={formData.maxBranches}
                    onChange={(e) => setFormData({ ...formData, maxBranches: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Max System Users</label>
                  <input
                    type="number"
                    value={formData.maxUsers}
                    onChange={(e) => setFormData({ ...formData, maxUsers: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Lead Entry Users</label>
                  <input
                    type="number"
                    value={formData.maxLeadEntryUsers}
                    onChange={(e) => setFormData({ ...formData, maxLeadEntryUsers: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Max Lead Quota</label>
                  <input
                    type="number"
                    value={formData.maxLeads}
                    onChange={(e) => setFormData({ ...formData, maxLeads: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Features (Comma-separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. Lead Management, WhatsApp Integration, Reports"
                    value={formData.features}
                    onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {editingPlan ? (
                  <button
                    type="button"
                    onClick={() => handleOpenDeleteModal(editingPlan)}
                    className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Plan</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-600/20 cursor-pointer hover:bg-indigo-700 transition-colors"
                  >
                    Save Plan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && deletingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-5 border border-slate-100">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100">
                <Trash2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Subscription Plan</h3>
                <p className="text-xs text-slate-500 font-medium">This action cannot be undone</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-2">
              <p className="font-semibold">
                Are you sure you want to delete <span className="font-extrabold text-slate-900">'{deletingPlan.name}'</span>?
              </p>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                This plan will be removed from future subscription options. Existing subscriptions assigned to this plan will remain intact.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeletingPlan(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeletePlan}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {isDeleting ? (
                  <span>Deleting...</span>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    <span>Delete Plan</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

