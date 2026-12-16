import { Injectable, Optional } from '@nestjs/common';
import { CanonicalModuleId } from '../modules/core/permissions/constants/canonical-modules';
import { NotificationGateway } from './notification.gateway';

export type DashboardInvalidationEventType =
  | 'lead.created'
  | 'lead.updated'
  | 'followup.completed'
  | 'counseling.completed'
  | 'admission.created'
  | 'payment.collected'
  | 'document.verified';

export type DashboardSectionType = 'kpis' | 'charts' | 'activities' | 'tasks';

export interface DashboardInvalidationSpec {
  modules: readonly CanonicalModuleId[];
  widgetKeys: readonly string[];
  sections: readonly DashboardSectionType[];
}

export const DASHBOARD_INVALIDATION_MATRIX: Record<
  DashboardInvalidationEventType,
  DashboardInvalidationSpec
> = {
  'lead.created': {
    modules: ['leads', 'dashboard'],
    widgetKeys: [
      'leads.total',
      'leads.today',
      'leads.open',
      'leads.assigned',
      'leads.status_distribution',
      'leads.conversion_trend',
      'dashboard.recent_activities',
    ],
    sections: ['kpis', 'charts', 'activities'],
  },
  'lead.updated': {
    modules: ['leads', 'followups', 'counseling', 'dashboard'],
    widgetKeys: [
      'leads.total',
      'leads.open',
      'leads.assigned',
      'leads.converted',
      'leads.lost',
      'leads.status_distribution',
      'leads.conversion_trend',
      'followups.today',
      'followups.pending',
      'followups.overdue',
      'followups.completed',
      'followups.completion_trend',
      'counseling.today',
      'counseling.upcoming',
      'counseling.pending',
      'counseling.performance',
      'dashboard.recent_activities',
      'dashboard.pending_tasks',
    ],
    sections: ['kpis', 'charts', 'activities', 'tasks'],
  },
  'followup.completed': {
    modules: ['followups', 'dashboard'],
    widgetKeys: [
      'followups.today',
      'followups.pending',
      'followups.overdue',
      'followups.completed',
      'followups.completion_trend',
      'dashboard.recent_activities',
      'dashboard.pending_tasks',
    ],
    sections: ['kpis', 'charts', 'activities', 'tasks'],
  },
  'counseling.completed': {
    modules: ['counseling', 'leads', 'admissions', 'dashboard'],
    widgetKeys: [
      'counseling.today',
      'counseling.upcoming',
      'counseling.pending',
      'counseling.completed',
      'counseling.performance',
      'leads.status_distribution',
      'leads.conversion_trend',
      'admissions.total',
      'admissions.pending',
      'dashboard.recent_activities',
      'dashboard.pending_tasks',
    ],
    sections: ['kpis', 'charts', 'activities', 'tasks'],
  },
  'admission.created': {
    modules: ['admissions', 'students', 'leads', 'documents', 'finance', 'dashboard'],
    widgetKeys: [
      'admissions.total',
      'admissions.today',
      'admissions.pending',
      'admissions.approved',
      'admissions.conversion_trend',
      'students.total',
      'students.active',
      'students.new',
      'leads.converted',
      'leads.conversion_trend',
      'documents.total',
      'documents.pending_verification',
      'finance.pending_fees',
      'dashboard.recent_activities',
      'dashboard.pending_tasks',
    ],
    sections: ['kpis', 'charts', 'activities', 'tasks'],
  },
  'payment.collected': {
    modules: ['finance', 'admissions', 'students', 'dashboard'],
    widgetKeys: [
      'finance.total_collection',
      'finance.today_collection',
      'finance.pending_fees',
      'finance.overdue_fees',
      'finance.refunds',
      'finance.collection_trend',
      'finance.pending_analysis',
      'dashboard.recent_activities',
      'dashboard.pending_tasks',
    ],
    sections: ['kpis', 'charts', 'activities', 'tasks'],
  },
  'document.verified': {
    modules: ['documents', 'admissions', 'dashboard'],
    widgetKeys: [
      'documents.total',
      'documents.uploaded',
      'documents.pending_verification',
      'documents.verified',
      'documents.rejected',
      'documents.verification_status',
      'dashboard.recent_activities',
      'dashboard.pending_tasks',
    ],
    sections: ['kpis', 'charts', 'activities', 'tasks'],
  },
};

export interface DashboardInvalidationPayload {
  event: DashboardInvalidationEventType;
  modules: CanonicalModuleId[];
  widgetKeys: string[];
  sections: DashboardSectionType[];
  timestamp: string;
}

@Injectable()
export class DashboardEventsService {
  private readonly moduleEpochs = new Map<string, number>();

  constructor(
    @Optional() private readonly notificationGateway?: NotificationGateway,
  ) {}

  private epochKey(organizationId: string | null | undefined, module: string): string {
    return `${organizationId || '__global__'}:${module}`;
  }

  getModuleEpoch(organizationId: string | null | undefined, module: string): number {
    return this.moduleEpochs.get(this.epochKey(organizationId, module)) || 0;
  }

  getCompositeEpoch(
    organizationId: string | null | undefined,
    modules: readonly string[],
  ): string {
    return modules.map((m) => `${m}=${this.getModuleEpoch(organizationId, m)}`).join('|');
  }

  bumpEpochs(organizationId: string | null | undefined, modules: readonly string[]): void {
    for (const mod of modules) {
      const k = this.epochKey(organizationId, mod);
      this.moduleEpochs.set(k, (this.moduleEpochs.get(k) || 0) + 1);
      if (organizationId) {
        const globalKey = this.epochKey(null, mod);
        this.moduleEpochs.set(globalKey, (this.moduleEpochs.get(globalKey) || 0) + 1);
      }
    }
  }

  /**
   * Emits targeted dashboard cache invalidation to verified organization/branch rooms.
   * Never broadcasts globally across tenants and never leaks domain PII or KPI values.
   */
  emitInvalidation(params: {
    event: DashboardInvalidationEventType;
    organizationId?: string | null;
    branchId?: string | null;
    assignedUserIds?: string[];
  }): DashboardInvalidationPayload {
    const spec = DASHBOARD_INVALIDATION_MATRIX[params.event];
    this.bumpEpochs(params.organizationId, spec.modules);

    const payload: DashboardInvalidationPayload = {
      event: params.event,
      modules: [...spec.modules],
      widgetKeys: [...spec.widgetKeys],
      sections: [...spec.sections],
      timestamp: new Date().toISOString(),
    };

    try {
      if (this.notificationGateway) {
        const cleanBranchId =
          params.branchId &&
          params.branchId !== 'all' &&
          params.branchId !== 'branch-all' &&
          params.branchId !== 'All Branches'
            ? String(params.branchId).trim()
            : null;

        if (cleanBranchId && params.organizationId) {
          this.notificationGateway.sendToBranch(cleanBranchId, 'dashboard:invalidate', payload);
          this.notificationGateway.sendToOrgAdmins(params.organizationId, 'dashboard:invalidate', payload);
        } else if (params.organizationId) {
          this.notificationGateway.sendToOrg(params.organizationId, 'dashboard:invalidate', payload);
        } else if (cleanBranchId) {
          this.notificationGateway.sendToBranch(cleanBranchId, 'dashboard:invalidate', payload);
        }

        if (Array.isArray(params.assignedUserIds)) {
          for (const uid of params.assignedUserIds) {
            if (uid && uid.trim()) {
              this.notificationGateway.sendToUser(uid.trim(), 'dashboard:invalidate', payload);
            }
          }
        }

        // Also broadcast synchronized crm:event to active branch and org
        const [entity] = String(params.event).split('.');
        this.notificationGateway.sendCrmEvent({
          event: params.event,
          entity,
          organizationId: params.organizationId,
          branchId: cleanBranchId,
          userId: Array.isArray(params.assignedUserIds) ? params.assignedUserIds[0] : null,
          data: { event: params.event, timestamp: payload.timestamp },
        });
      }
    } catch {
      // Non-blocking Socket.IO emission
    }

    return payload;
  }
}

