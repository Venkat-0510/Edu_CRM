import { SingleLeadFormData, LeadSubmissionResponse, BulkPreviewRow, BulkPreviewSummary, DuplicateTimelineData } from '@/types/lead-entry';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;

function getAuthHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const leadEntryService = {
  /**
   * Add Single Lead
   */
  async addSingleLead(formData: SingleLeadFormData): Promise<LeadSubmissionResponse> {
    const response = await fetch(`${API_BASE}/lead-entry/single`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(formData),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to submit lead');
    }

    return response.json();
  },

  /**
   * Preview Bulk Uploaded Items
   */
  async previewBulk(items: any[]): Promise<{
    success: boolean;
    summary: BulkPreviewSummary;
    data: BulkPreviewRow[];
  }> {
    const response = await fetch(`${API_BASE}/lead-entry/bulk-preview`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ items }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to preview bulk file');
    }

    return response.json();
  },

  /**
   * Confirm Bulk Lead Upload
   */
  async confirmBulk(items: BulkPreviewRow[]): Promise<{
    success: boolean;
    message: string;
    data: { totalProcessed: number; createdPrimary: number; createdDuplicates: number };
  }> {
    const response = await fetch(`${API_BASE}/lead-entry/bulk`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ items }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to confirm bulk import');
    }

    return response.json();
  },

  /**
   * Fetch User Dashboard Stats
   */
  async getDashboardStats(): Promise<{
    success: boolean;
    data: { totalLeadsAdded: number; institutionName: string; branchName: string };
  }> {
    const response = await fetch(`${API_BASE}/lead-entry/dashboard-stats`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch dashboard stats');
    }

    return response.json();
  },

  /**
   * Fetch Duplicate Timeline History for Branch Admin / Super Admin
   */
  async getDuplicateTimeline(leadId: string): Promise<{
    success: boolean;
    data: DuplicateTimelineData;
  }> {
    const response = await fetch(`${API_BASE}/lead-entry/duplicate-timeline/${leadId}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch duplicate timeline history');
    }

    return response.json();
  },

  /**
   * Download Sample Template CSV
   */
  async downloadSampleTemplate(): Promise<void> {
    try {
      const response = await fetch(`${API_BASE}/lead-entry/sample-template`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error('Failed to download template from server');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lead_entry_sample_template.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      const csvHeaders = "Student Name,Mobile,Email,Course,Source,Branch\n";
      const sampleRows = [
        `"Aarav Sharma","9876543210","aarav.s@example.com","BCA","Website","VSFGC"`,
        `"Meera Nair","9123456780","meera.nair@example.com","MBA","Social Media","V-TECH SOLUTIONS"`,
        `"Rohan Deshmukh","9822334455","rohan.d@example.com","B.Tech","Referral","VVFGC"`
      ].join("\n");
      const blob = new Blob([csvHeaders + sampleRows], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Sample_Student_Leads_Template.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  },
};
