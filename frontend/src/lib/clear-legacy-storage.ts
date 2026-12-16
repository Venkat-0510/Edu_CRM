export function clearLegacyLocalStorageData() {
  if (typeof window === 'undefined') return;

  // Full clean reset of all leads, admissions, students, finance, counseling, and follow-ups
  const FULL_RESET_FLAG = 'crm_full_clean_slate_v6';
  if (!localStorage.getItem(FULL_RESET_FLAG)) {
    try {
      localStorage.setItem('system_leads_list', '[]');
      localStorage.setItem('system_admissions_list', '[]');
      localStorage.setItem('system_students_list', '[]');
      localStorage.setItem('system_counseling_list', '[]');
      localStorage.setItem('system_followups_list', '[]');
      localStorage.setItem('system_finance_payments', '[]');
      localStorage.setItem('crm_student_payments', '[]');
      localStorage.setItem('system_payments_list', '[]');
      localStorage.setItem('crm_activity_logs', '[]');
      localStorage.removeItem('crm_active_whatsapp_lead');
      localStorage.setItem('crm_reassigned_leads_map', '{}');
      localStorage.setItem('crm_telecaller_leads_map', '{}');
      localStorage.setItem('crm_counselor_leads_map', '{}');
      localStorage.setItem('crm_reassigned_status_map', '{}');

      const purgeList = [
        '75e6e95b-e336-4571-a05e-66e3fcbaab6c', 'LEAD-5991', '5991', 'ADM-2026-5991', 'adm-ADM-2026-5991', 'adm-5991', 'adm-2026-5991',
        '5341be08-9c33-43f1-b725-49cf8a3c210e', 'LEAD-2927', '2927', 'ADM-2026-2927', 'adm-ADM-2026-2927', 'adm-2927', 'adm-2026-2927',
        'a5f886fa-8c94-4f3b-92af-97d26db2aa9c', 'LEAD-1554', '1554', 'ADM-2026-1554', 'adm-ADM-2026-1554', 'adm-1554', 'adm-2026-1554',
        'ac5e385a-dc9c-439b-bed7-8685840acd7f', 'LEAD-9541', '9541', 'ADM-2026-9541', 'adm-ADM-2026-9541', 'adm-9541', 'adm-2026-9541',
        'd3bff0d3-1ed3-4991-b5d4-e1fa43de4519', 'LEAD-6864', '6864', 'ADM-2026-6864', 'adm-ADM-2026-6864', 'adm-6864', 'adm-2026-6864',
        'dc7eec8d-0e73-41e1-9074-17d034794e60', 'LEAD-3548', '3548', 'ADM-2026-3548', 'adm-ADM-2026-3548', 'adm-3548', 'adm-2026-3548',
        '17ae7fa0-507f-4e71-a5f8-2849d54c176d', 'LEAD-2967', '2967', 'ADM-2026-2967', 'adm-ADM-2026-2967', 'adm-2967', 'adm-2026-2967',
        'LEAD-3773', '3773', 'CNS-3773', 'FLP-3773', 'lead-1792601022547'
      ];

      const deletedSet = new Set<string>();
      purgeList.forEach((id) => deletedSet.add(id.toLowerCase()));
      localStorage.setItem('crm_deleted_leads_set', JSON.stringify(Array.from(deletedSet)));
      localStorage.setItem(FULL_RESET_FLAG, 'true');

      // Clear admissions on backend as well
      const token = localStorage.getItem('token');
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }).catch(() => { });

      // Dispatch event to inform all views to sync empty state
      window.dispatchEvent(new Event('leads_updated'));
      window.dispatchEvent(new Event('admissions_updated'));
      window.dispatchEvent(new Event('students_updated'));
      window.dispatchEvent(new Event('finance_updated'));
      window.dispatchEvent(new Event('counseling_updated'));
      window.dispatchEvent(new Event('followups_updated'));
      window.dispatchEvent(new CustomEvent('crm_leads_cleared'));
    } catch (e) { }
  }

  const obsoleteKeys: string[] = [];

  obsoleteKeys.forEach((key) => {
    localStorage.removeItem(key);
  });

  // Synchronize deletion of LEAD-3773 across all panels
  const CLEANUP_KEY_3773 = 'crm_cleanup_3773_done_v1';
  if (!localStorage.getItem(CLEANUP_KEY_3773)) {
    try {
      const deletedSet = new Set<string>(JSON.parse(localStorage.getItem('crm_deleted_leads_set') || '[]'));
      const purgeList = [
        'LEAD-3773',
        '3773',
        'CNS-3773',
        'FLP-3773',
        'cns-lead-3773',
        'cns-lead-LEAD-3773',
        '7676075377',
        'mob-7676075377',
        'test_7676075377'
      ];
      purgeList.forEach((x) => deletedSet.add(x));
      localStorage.setItem('crm_deleted_leads_set', JSON.stringify(Array.from(deletedSet)));

      const isPurged = (item: any) => {
        if (!item) return false;
        const id = String(item.id || '');
        const leadId = String(item.leadId || '');
        const cnsId = String(item.counselingId || '');
        const flpId = String(item.followupId || '');
        const mob = (item.mobile || item.phone || '').replace(/[^\d]/g, '');
        const name = (item.studentName || item.name || '').trim().toLowerCase();
        return (
          id.includes('3773') ||
          leadId.includes('3773') ||
          cnsId.includes('3773') ||
          flpId.includes('3773') ||
          mob.includes('7676075377') ||
          (name === 'test' && mob.includes('7676075377'))
        );
      };

      const storedLeads = JSON.parse(localStorage.getItem('system_leads_list') || '[]');
      localStorage.setItem('system_leads_list', JSON.stringify(storedLeads.filter((l: any) => !isPurged(l))));

      const storedCns = JSON.parse(localStorage.getItem('system_counseling_list') || '[]');
      localStorage.setItem('system_counseling_list', JSON.stringify(storedCns.filter((c: any) => !isPurged(c))));

      const storedFlp = JSON.parse(localStorage.getItem('system_followups_list') || '[]');
      localStorage.setItem('system_followups_list', JSON.stringify(storedFlp.filter((f: any) => !isPurged(f))));

      // Also clean up reassignments
      const reassignedMap = JSON.parse(localStorage.getItem('crm_reassigned_leads_map') || '{}');
      const telecallerMap = JSON.parse(localStorage.getItem('crm_telecaller_leads_map') || '{}');
      purgeList.forEach((k) => {
        delete reassignedMap[k];
        delete telecallerMap[k];
      });
      localStorage.setItem('crm_reassigned_leads_map', JSON.stringify(reassignedMap));
      localStorage.setItem('crm_telecaller_leads_map', JSON.stringify(telecallerMap));

      localStorage.setItem(CLEANUP_KEY_3773, 'true');
      window.dispatchEvent(new Event('leads_updated'));
      window.dispatchEvent(new Event('counseling_updated'));
      window.dispatchEvent(new Event('followups_updated'));
    } catch (e) { }
  }

  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('crm_leads_mobile_') || key.startsWith('lead_entry_count_')) {
        localStorage.removeItem(key);
      }
    });
  } catch (e) { }
}
