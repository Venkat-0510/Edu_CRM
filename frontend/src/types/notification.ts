export type NotificationType = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' | 'REMINDER' | 'ALERT';
export type NotificationPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type NotificationChannel = 'IN_APP' | 'WHATSAPP' | 'EMAIL' | 'SMS';
export type NotificationStatus = 'UNREAD' | 'READ' | 'ARCHIVED';

export type CRMRoleTarget =
  | 'SUPER_ADMIN'
  | 'BRANCH_ADMIN'
  | 'TELECALLER'
  | 'COUNSELOR'
  | 'ADMISSION_EXECUTIVE'
  | 'ACCOUNTANT'
  | 'DOCUMENT_VERIFICATION';

export interface ChannelMatrixRules {
  inApp: boolean;
  whatsapp: 'REQUIRED' | 'OPTIONAL' | 'NO';
  sms: 'REQUIRED' | 'OPTIONAL' | 'NO';
  email: 'REQUIRED' | 'OPTIONAL' | 'NO' | 'RECEIPT';
}

export interface RoleNotificationRule {
  id: string;
  code: string;
  targetRole: CRMRoleTarget;
  title: string;
  defaultTemplate: string;
  category: string;
  priority: NotificationPriority;
  notificationType: NotificationType;
  relatedEntity: string;
  channels: ChannelMatrixRules;
  variables: string[];
}

export interface CRMNotification {
  id: string;
  organizationId: string;
  branchId?: string | null;
  userId: string;
  title: string;
  message: string;
  notificationType: NotificationType;
  priority: NotificationPriority;
  channel: NotificationChannel;
  status: NotificationStatus;
  relatedEntity?: string | null;
  entityId?: string | null;
  actionUrl?: string | null;
  metadata?: Record<string, any> | null;
  readAt?: string | null;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationQueryParams {
  page?: number;
  limit?: number;
  status?: 'ALL' | 'UNREAD' | 'READ';
  notificationType?: NotificationType;
  priority?: NotificationPriority;
  search?: string;
}

export interface NotificationsListResponse {
  items: CRMNotification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unreadCount: number;
}

