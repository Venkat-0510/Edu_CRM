import { Injectable, NotFoundException, ConflictException, OnModuleInit, Optional } from '@nestjs/common';
import { SystemModulesRepository } from '../repositories/system-modules.repository';
import { PermissionsRepository } from '../repositories/permissions.repository';
import { PermissionTemplatesRepository } from '../repositories/permission-templates.repository';
import { CreateSystemModuleDto } from '../dto/create-system-module.dto';
import { UpdateSystemModuleDto } from '../dto/update-system-module.dto';
import { CreatePermissionDto } from '../dto/create-permission.dto';
import { UpdatePermissionDto } from '../dto/update-permission.dto';
import { CreatePermissionTemplateDto } from '../dto/create-permission-template.dto';
import { UpdatePermissionTemplateDto } from '../dto/update-permission-template.dto';
import { SystemModuleQueryDto } from '../dto/system-module-query.dto';
import { PermissionTemplateQueryDto } from '../dto/permission-template-query.dto';
import { StatusEnum } from '@prisma/client';
import { NotificationGateway } from '../../../../websocket/notification.gateway';

@Injectable()
export class PermissionsService implements OnModuleInit {
  constructor(
    private readonly systemModulesRepository: SystemModulesRepository,
    private readonly permissionsRepository: PermissionsRepository,
    private readonly permissionTemplatesRepository: PermissionTemplatesRepository,
    @Optional() private readonly notificationGateway?: NotificationGateway,
  ) {}

  private broadcastPermissionUpdate(reason: string, payload?: Record<string, any>) {
    try {
      this.notificationGateway?.broadcast('permissions:updated', {
        reason,
        timestamp: new Date().toISOString(),
        ...payload,
      });
    } catch {
      // Non-blocking push
    }
  }

  async onModuleInit() {
    await this.seedDefaultModulesAndPermissions();
    await this.seedDefaultTemplates();
  }

  /**
   * Automatically seed initial default system modules & permissions if database is empty or outdated.
   */
  async seedDefaultModulesAndPermissions() {
    // Handle module name aliases/migrations
    const nameAliases = [
      { oldName: 'Reports', newName: 'Reports & Analytics' },
      { oldName: 'Academic Masters', newName: 'Masters' },
      { oldName: 'Leads', newName: 'Lead Management' },
    ];

    for (const alias of nameAliases) {
      const oldMod = await this.systemModulesRepository.findByName(alias.oldName);
      if (oldMod) {
        const newMod = await this.systemModulesRepository.findByName(alias.newName);
        if (!newMod) {
          await this.systemModulesRepository.update(oldMod.id, { name: alias.newName });
        }
      }
    }

    const allModules = [
      {
        name: 'Dashboard',
        subText: 'Dashboard access and overview permissions',
        icon: 'LayoutDashboard',
        isSystem: true,
        permissions: [
          { name: 'View Dashboard', actionKey: 'dashboard.view', description: 'Allows user to view dashboard overview & KPIs', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Export Dashboard', actionKey: 'dashboard.export', description: 'Allows user to export dashboard summary reports', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'WhatsApp',
        subText: 'Official WhatsApp messaging, templates & contacts management',
        icon: 'MessageSquare',
        isSystem: true,
        permissions: [
          { name: 'View WhatsApp', actionKey: 'whatsapp.view', description: 'View WhatsApp integration overview', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Send Message', actionKey: 'whatsapp.send_message', description: 'Send standard WhatsApp chat messages', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Send Template Message', actionKey: 'whatsapp.send_template_message', description: 'Send pre-approved Meta WhatsApp templates', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'View Conversations', actionKey: 'whatsapp.view_conversations', description: 'Access active student and lead chat threads', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'View Conversation History', actionKey: 'whatsapp.view_conversation_history', description: 'Access archived conversation history', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Template', actionKey: 'whatsapp.create_template', description: 'Submit new Meta WhatsApp message template', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Edit Template', actionKey: 'whatsapp.edit_template', description: 'Modify draft WhatsApp message templates', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Delete Template', actionKey: 'whatsapp.delete_template', description: 'Remove WhatsApp message template', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Manage Contacts', actionKey: 'whatsapp.manage_contacts', description: 'Manage WhatsApp contact directory', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Import Contacts', actionKey: 'whatsapp.import_contacts', description: 'Import contacts for WhatsApp broadcasts', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Export Contacts', actionKey: 'whatsapp.export_contacts', description: 'Export WhatsApp contact lists', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Manage WhatsApp Settings', actionKey: 'whatsapp.manage_settings', description: 'Configure WhatsApp Business API & Webhook settings', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'User Management',
        subText: 'Staff accounts, password resets & access rights control',
        icon: 'User',
        isSystem: true,
        permissions: [
          { name: 'View Users', actionKey: 'users.view', description: 'Access staff and system user directory', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Users', actionKey: 'users.create', description: 'Add new staff user accounts', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Users', actionKey: 'users.edit', description: 'Update user profiles and roles', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Users', actionKey: 'users.delete', description: 'Soft-delete staff user accounts', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Assign Users', actionKey: 'users.assign', description: 'Assign roles and templates to users', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Export Users', actionKey: 'users.export', description: 'Export user directory to Excel/CSV', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Activate Users', actionKey: 'users.activate', description: 'Activate user access', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Deactivate Users', actionKey: 'users.deactivate', description: 'Deactivate staff account access', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Reset Password', actionKey: 'users.reset_password', description: 'Trigger user password reset', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Lead Management',
        subText: 'Lead capture, assignment, timeline tracking & bulk entry',
        icon: 'Target',
        isSystem: true,
        permissions: [
          { name: 'View Leads', actionKey: 'leads.view', description: 'Access lead lists and profiles', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Lead', actionKey: 'leads.create', description: 'Create individual lead records', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Lead', actionKey: 'leads.edit', description: 'Modify lead details and status', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Lead', actionKey: 'leads.delete', description: 'Permanently remove lead records', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Assign Lead', actionKey: 'leads.assign', description: 'Assign leads to counselors or telecallers', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Transfer Lead', actionKey: 'leads.transfer', description: 'Transfer lead ownership across staff or branches', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Import Leads', actionKey: 'leads.import', description: 'Bulk import leads from CSV/Excel', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Export Leads', actionKey: 'leads.export', description: 'Export lead directory records', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Merge Duplicates', actionKey: 'leads.merge_duplicates', description: 'Detect and merge duplicate lead profiles', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'View Lead Timeline', actionKey: 'leads.view_timeline', description: 'View audit activity timeline for leads', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Add Single Lead', actionKey: 'leads.add_single', description: 'Quick entry for a single lead', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Bulk Add Leads', actionKey: 'leads.bulk_add', description: 'Batch entry for multiple leads', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Admissions',
        subText: 'Student application, approvals and enrollment portal',
        icon: 'GraduationCap',
        isSystem: true,
        permissions: [
          { name: 'View Admissions', actionKey: 'admissions.view', description: 'Access student admission applications', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Admission', actionKey: 'admissions.create', description: 'Submit new student admission', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Admission', actionKey: 'admissions.edit', description: 'Update application details', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Approve Admission', actionKey: 'admissions.approve', description: 'Formally approve student admission', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Cancel Admission', actionKey: 'admissions.cancel', description: 'Cancel or reject admission application', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Delete Admission', actionKey: 'admissions.delete', description: 'Delete admission records', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Export Admissions', actionKey: 'admissions.export', description: 'Export admission records', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Print Admission Form', actionKey: 'admissions.print_form', description: 'Print filled application form PDF', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Generate Admission Number', actionKey: 'admissions.generate_number', description: 'Auto-generate official student admission number', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Students',
        subText: 'Enrolled student directory, ID cards and history',
        icon: 'UsersRound',
        isSystem: true,
        permissions: [
          { name: 'View Students', actionKey: 'students.view', description: 'Browse enrolled student directory', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Student', actionKey: 'students.create', description: 'Register new enrolled student profile', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Student', actionKey: 'students.edit', description: 'Update student academic and personal profiles', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Student', actionKey: 'students.delete', description: 'Delete student profile', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Export Students', actionKey: 'students.export', description: 'Export student directory', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Print ID Card', actionKey: 'students.print_id_card', description: 'Generate and print official student ID card', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'View Student History', actionKey: 'students.view_history', description: 'View full academic and payment history', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Finance',
        subText: 'Fee payments, ledger & transaction records',
        icon: 'CreditCard',
        isSystem: true,
        permissions: [
          { name: 'View Payments', actionKey: 'finance.view', description: 'View fee payments and ledger transactions', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Collect Fee', actionKey: 'finance.collect_fee', description: 'Collect student fee payment', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Payment', actionKey: 'finance.edit_payment', description: 'Modify transaction details or discount notes', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Payment', actionKey: 'finance.delete', description: 'Delete fee payment transaction', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Refund', actionKey: 'finance.refund', description: 'Process fee refund or credit note', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Print Receipt', actionKey: 'finance.print_receipt', description: 'Generate and print fee payment receipt', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Export Reports', actionKey: 'finance.export_reports', description: 'Export financial statement reports', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Reports & Analytics',
        subText: 'Performance analytics, exports and PDF summary reports',
        icon: 'ClipboardList',
        isSystem: true,
        permissions: [
          { name: 'View Reports', actionKey: 'reports.view', description: 'Access executive reports dashboard', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Export Excel', actionKey: 'reports.export_excel', description: 'Export analytical data in Excel workbook format', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Export PDF', actionKey: 'reports.export_pdf', description: 'Export analytical reports in PDF document format', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Print Reports', actionKey: 'reports.print_reports', description: 'Print summary reports', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Masters',
        subText: 'Courses, batches, fee structures, lead sources & org setup',
        icon: 'GraduationCap',
        isSystem: true,
        permissions: [
          { name: 'View Masters', actionKey: 'masters.view', description: 'View master data tables (Courses, Batches, Fee Structures, Lead Sources, etc.)', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Master Data', actionKey: 'masters.create', description: 'Create new master records', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Master Data', actionKey: 'masters.edit', description: 'Update existing master configurations', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Master Data', actionKey: 'masters.delete', description: 'Delete master data records', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Activate Master Data', actionKey: 'masters.activate', description: 'Activate master record status', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Deactivate Master Data', actionKey: 'masters.deactivate', description: 'Deactivate master record status', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Follow-ups',
        subText: 'Follow-up management and log tracking',
        icon: 'MessageSquare',
        isSystem: true,
        permissions: [
          { name: 'View Follow-ups', actionKey: 'followups.view', description: 'View scheduled call list', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Schedule Call', actionKey: 'followups.create', description: 'Add new follow-up reminder', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Log Outcome', actionKey: 'followups.edit', description: 'Update follow-up call result', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Scheduled', actionKey: 'followups.delete', description: 'Remove follow-up schedule', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Counseling',
        subText: 'Counseling & sessions schedule controls',
        icon: 'User',
        isSystem: true,
        permissions: [
          { name: 'View Sessions', actionKey: 'counseling.view', description: 'View counseling appointments', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Schedule Counseling', actionKey: 'counseling.create', description: 'Book new counseling session', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Update Notes', actionKey: 'counseling.edit', description: 'Add session feedback notes', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Counseling', actionKey: 'counseling.delete', description: 'Remove counseling session', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Approve Counseling', actionKey: 'counseling.approve', description: 'Complete or approve counseling outcome', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Assign Counselor', actionKey: 'counseling.assign', description: 'Assign student to counselor', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Documents',
        subText: 'Uploaded student certificates & files',
        icon: 'ClipboardList',
        isSystem: true,
        permissions: [
          { name: 'View Files', actionKey: 'documents.view', description: 'View uploaded documents', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Upload Document', actionKey: 'documents.create', description: 'Attach certificates & files', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Document', actionKey: 'documents.edit', description: 'Update or replace document details', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Verify Document', actionKey: 'documents.verify', description: 'Mark uploaded document as verified', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Reject Document', actionKey: 'documents.reject', description: 'Reject uploaded document with reason', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Download Document', actionKey: 'documents.download', description: 'Download individual student document', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Document', actionKey: 'documents.delete', description: 'Delete uploaded file', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Download Archive', actionKey: 'documents.export', description: 'Download document zip or CSV', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Tasks & Calendar',
        subText: 'Staff schedule, reminders & task tracking',
        icon: 'Calendar',
        isSystem: true,
        permissions: [
          { name: 'View Calendar', actionKey: 'tasks.view', description: 'Access staff calendar', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Task', actionKey: 'tasks.create', description: 'Assign new reminder/task', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Update Task', actionKey: 'tasks.edit', description: 'Change task status', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Task', actionKey: 'tasks.delete', description: 'Remove completed task', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Meetings',
        subText: 'Campus visits and demo schedules',
        icon: 'Calendar',
        isSystem: true,
        permissions: [
          { name: 'View Meetings', actionKey: 'meetings.view', description: 'View campus visit schedules', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Book Visit', actionKey: 'meetings.create', description: 'Schedule campus visit', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Reschedule', actionKey: 'meetings.edit', description: 'Modify meeting time & venue', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Cancel Meeting', actionKey: 'meetings.delete', description: 'Delete meeting booking', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Roles & Permissions',
        subText: 'Permission template matrix & access configuration',
        icon: 'Shield',
        isSystem: true,
        permissions: [
          { name: 'View Matrix', actionKey: 'roles.view', description: 'View role permission matrix', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Template', actionKey: 'roles.create', description: 'Create custom permission template', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Matrix', actionKey: 'roles.edit', description: 'Modify permission checkboxes', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Delete Template', actionKey: 'roles.delete', description: 'Delete permission template', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Approve Override', actionKey: 'roles.approve', description: 'Approve custom permission override', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Branch Settings',
        subText: 'Branch profile & system configuration parameters',
        icon: 'Shield',
        isSystem: true,
        permissions: [
          { name: 'View Branch Info', actionKey: 'settings.view', description: 'View branch settings', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Edit Branch Configuration', actionKey: 'settings.edit', description: 'Modify branch details', isDefault: true, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Branches',
        subText: 'Organization campus branches directory and setup',
        icon: 'Building2',
        isSystem: true,
        permissions: [
          { name: 'View Branches', actionKey: 'branches.view', description: 'View branch list & details', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Create Branch', actionKey: 'branches.create', description: 'Create new campus branch', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Edit Branch', actionKey: 'branches.edit', description: 'Modify branch details & status', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Delete Branch', actionKey: 'branches.delete', description: 'Remove branch record', isDefault: false, status: StatusEnum.ACTIVE },
          { name: 'Export Branches', actionKey: 'branches.export', description: 'Export branches Excel workbook', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
      {
        name: 'Integrations',
        subText: 'API keys, webhooks and lead source integrations',
        icon: 'Blocks',
        isSystem: true,
        permissions: [
          { name: 'View Integrations', actionKey: 'integrations.view', description: 'View connected integrations & API keys', isDefault: true, status: StatusEnum.ACTIVE },
          { name: 'Manage Integrations', actionKey: 'integrations.manage', description: 'Create, rotate or toggle integrations & API keys', isDefault: false, status: StatusEnum.ACTIVE },
        ],
      },
    ];

    for (const modData of allModules) {
      let existingMod = await this.systemModulesRepository.findByName(modData.name);
      if (!existingMod) {
        existingMod = await this.systemModulesRepository.create({
          name: modData.name,
          subText: modData.subText,
          icon: modData.icon,
          isSystem: modData.isSystem,
          status: StatusEnum.ACTIVE,
        });
      } else if (!existingMod.subText || !existingMod.icon) {
        await this.systemModulesRepository.update(existingMod.id, {
          ...(existingMod.subText ? {} : { subText: modData.subText }),
          ...(existingMod.icon ? {} : { icon: modData.icon }),
        });
      }

      for (const permData of modData.permissions) {
        const existingPerms = (existingMod as any).permissions || [];
        const foundPerm = existingPerms.find((p: any) => p.actionKey === permData.actionKey || p.name === permData.name);
        const existingByAction = await this.permissionsRepository.findByActionKey(permData.actionKey);
        if (!foundPerm && !existingByAction) {
          try {
            await this.permissionsRepository.create({
              moduleId: existingMod.id,
              name: permData.name,
              actionKey: permData.actionKey,
              description: permData.description,
              isDefault: permData.isDefault,
              status: permData.status,
            });
          } catch (err) {
            // Ignore duplicate permission seeding error to allow app startup
          }
        }
      }
    }
  }

  /**
   * Seed default permission templates if empty
   */
  async seedDefaultTemplates() {
    const { total } = await this.permissionTemplatesRepository.findAll({ page: 1, limit: 1 });
    if (total > 0) {
      return;
    }

    const defaultTemplates: CreatePermissionTemplateDto[] = [
      {
        name: 'Branch Admin',
        description: 'Full branch operations — all modules with complete access',
        color: '#635BFF',
        status: StatusEnum.ACTIVE,
        usersAssigned: 8,
        createdBy: 'Super Admin',
        modules: [
          {
            module: 'Dashboard',
            subText: 'Dashboard access and overview permissions',
            allowedActions: ['view', 'export'],
            permissions: { view: true, export: true },
          },
          {
            module: 'Leads',
            subText: 'Lead management and assignment parameters',
            allowedActions: ['view', 'create', 'edit', 'delete', 'assign', 'export'],
            permissions: { view: true, create: true, edit: true, delete: true, assign: true, export: true },
          },
          {
            module: 'Follow-ups',
            subText: 'Follow-up management and log tracking',
            allowedActions: ['view', 'create', 'edit', 'delete'],
            permissions: { view: true, create: true, edit: true, delete: true },
          },
          {
            module: 'Counseling',
            subText: 'Counseling & sessions schedule controls',
            allowedActions: ['view', 'create', 'edit', 'assign'],
            permissions: { view: true, create: true, edit: true, assign: true },
          },
        ],
      },
      {
        name: 'Telecaller',
        description: 'Manage leads, follow-ups and calls only',
        color: '#0EA5E9',
        status: StatusEnum.ACTIVE,
        usersAssigned: 15,
        createdBy: 'Super Admin',
        modules: [
          {
            module: 'Dashboard',
            subText: 'Dashboard access and overview permissions',
            allowedActions: ['view', 'export'],
            permissions: { view: true, export: false },
          },
          {
            module: 'Leads',
            subText: 'Lead management and assignment parameters',
            allowedActions: ['view', 'create', 'edit', 'delete', 'assign', 'export'],
            permissions: { view: true, create: true, edit: true, delete: false, assign: false, export: false },
          },
          {
            module: 'Follow-ups',
            subText: 'Follow-up management and log tracking',
            allowedActions: ['view', 'create', 'edit', 'delete'],
            permissions: { view: true, create: true, edit: true, delete: false },
          },
        ],
      },
      {
        name: 'Counselor',
        description: 'Counseling, meetings & lead conversion access',
        color: '#10B981',
        status: StatusEnum.ACTIVE,
        usersAssigned: 10,
        createdBy: 'Super Admin',
        modules: [
          {
            module: 'Dashboard',
            subText: 'Dashboard access and overview permissions',
            allowedActions: ['view', 'export'],
            permissions: { view: true, export: false },
          },
          {
            module: 'Leads',
            subText: 'Lead management and assignment parameters',
            allowedActions: ['view', 'create', 'edit', 'delete', 'assign', 'export'],
            permissions: { view: true, create: false, edit: true, delete: false, assign: true, export: false },
          },
          {
            module: 'Follow-ups',
            subText: 'Follow-up management and log tracking',
            allowedActions: ['view', 'create', 'edit', 'delete'],
            permissions: { view: true, create: true, edit: true, delete: false },
          },
          {
            module: 'Counseling',
            subText: 'Counseling & sessions schedule controls',
            allowedActions: ['view', 'create', 'edit', 'assign'],
            permissions: { view: true, create: true, edit: true, assign: false },
          },
        ],
      },
    ];

    for (const tpl of defaultTemplates) {
      await this.permissionTemplatesRepository.create(tpl);
    }
  }

  // --- Module Operations ---

  async createModule(dto: CreateSystemModuleDto) {
    const existing = await this.systemModulesRepository.findByName(dto.name);
    if (existing) {
      throw new ConflictException(`System module "${dto.name}" already exists.`);
    }

    const created = await this.systemModulesRepository.create(dto);
    this.broadcastPermissionUpdate('module_created', { moduleId: created?.id });
    return created;
  }

  private async enrichModulesWithRoleUsage(items: any[]) {
    try {
      const tplRes = await this.permissionTemplatesRepository.findAll({ page: 1, limit: 200 });
      const activeTpls = (tplRes?.items || []).filter((t: any) => t.status === StatusEnum.ACTIVE);
      return items.map((mod) => {
        const modLower = (mod.name || '').toLowerCase().trim();
        const usedBy = activeTpls
          .filter((t: any) => {
            const mods = Array.isArray(t.modules) ? t.modules : [];
            return mods.some((tm: any) => {
              const tmName = (tm?.module || tm?.name || '').toLowerCase().trim();
              if (!tmName) return false;
              const nameMatch =
                tmName === modLower ||
                (tmName.includes('lead') && modLower.includes('lead')) ||
                (tmName.includes('report') && modLower.includes('report')) ||
                (tmName.includes('master') && modLower.includes('master')) ||
                (tmName.includes('whatsapp') && modLower.includes('whatsapp')) ||
                (tmName.includes('student') && modLower.includes('student')) ||
                (tmName.includes('admission') && modLower.includes('admission')) ||
                (tmName.includes('finance') && modLower.includes('finance')) ||
                (tmName.includes('setting') && modLower.includes('setting')) ||
                (tmName.includes('branch') && modLower.includes('branch')) ||
                (tmName.includes('user') && modLower.includes('user')) ||
                (tmName.includes('document') && modLower.includes('document')) ||
                (tmName.includes('task') && modLower.includes('task')) ||
                (tmName.includes('meet') && modLower.includes('meet')) ||
                (tmName.includes('counsel') && modLower.includes('counsel')) ||
                (tmName.includes('follow') && modLower.includes('follow')) ||
                (tmName.includes('role') && modLower.includes('role'));
              if (!nameMatch) return false;
              const perms = tm.permissions && typeof tm.permissions === 'object' ? Object.values(tm.permissions) : [];
              const actPerms = tm.actionPermissions && typeof tm.actionPermissions === 'object' ? Object.values(tm.actionPermissions) : [];
              return [...perms, ...actPerms].some((v) => v === true);
            });
          })
          .map((t: any) => t.name);

        // Super Admin has system-wide access to all core modules
        if (!usedBy.includes('Super Admin')) {
          usedBy.unshift('Super Admin');
        }

        return {
          ...mod,
          roleUsage: usedBy.length,
          usedByRoles: usedBy,
        };
      });
    } catch {
      return items;
    }
  }

  async findAllModules(query: SystemModuleQueryDto) {
    const res = await this.systemModulesRepository.findAll(query);
    if (res?.items) {
      res.items = await this.enrichModulesWithRoleUsage(res.items);
    }
    return res;
  }

  async findModuleById(id: string) {
    const module = await this.systemModulesRepository.findById(id);
    if (!module) {
      throw new NotFoundException(`System module with ID "${id}" not found.`);
    }
    return module;
  }

  async updateModule(id: string, dto: UpdateSystemModuleDto) {
    await this.findModuleById(id);

    if (dto.name) {
      const existing = await this.systemModulesRepository.findByName(dto.name);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Module with name "${dto.name}" already exists.`);
      }
    }

    const updated = await this.systemModulesRepository.update(id, dto);
    this.broadcastPermissionUpdate('module_updated', { moduleId: id, status: dto.status });
    return updated;
  }

  async removeModule(id: string) {
    await this.findModuleById(id);
    const removed = await this.systemModulesRepository.remove(id);
    this.broadcastPermissionUpdate('module_deleted', { moduleId: id });
    return removed;
  }

  // --- Permission Operations ---

  async createPermission(moduleId: string, dto: CreatePermissionDto) {
    const module = await this.findModuleById(moduleId);

    const modSlug = module.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const actionSlug = dto.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    // Auto generate stable actionKey if not explicitly provided
    const actionKey = (dto.actionKey || `${modSlug}.${actionSlug || 'custom'}`).toLowerCase().trim();

    const existingKey = await this.permissionsRepository.findByActionKey(actionKey);
    if (existingKey) {
      throw new ConflictException(`Permission action key "${actionKey}" already exists.`);
    }

    const created = await this.permissionsRepository.create({
      ...dto,
      moduleId,
      actionKey,
    });
    this.broadcastPermissionUpdate('permission_created', { moduleId, actionKey });
    return created;
  }

  async findPermissionsByModule(moduleId: string) {
    await this.findModuleById(moduleId);
    return this.permissionsRepository.findByModuleId(moduleId);
  }

  async updatePermission(id: string, dto: UpdatePermissionDto) {
    const existing = await this.permissionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Permission with ID "${id}" not found.`);
    }

    // Preserve actionKey stability: editing name/description/default/status never alters actionKey
    const { actionKey: _immutableKey, ...safeDto } = dto as any;
    const updated = await this.permissionsRepository.update(id, safeDto);
    this.broadcastPermissionUpdate('permission_updated', {
      permissionId: id,
      actionKey: existing.actionKey,
      status: safeDto.status,
    });
    return updated;
  }

  async removePermission(id: string) {
    const existing = await this.permissionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Permission with ID "${id}" not found.`);
    }

    const removed = await this.permissionsRepository.remove(id);
    this.broadcastPermissionUpdate('permission_deleted', {
      permissionId: id,
      actionKey: existing.actionKey,
    });
    return removed;
  }

  // --- Permission Template Operations ---

  async createTemplate(dto: CreatePermissionTemplateDto) {
    const existing = await this.permissionTemplatesRepository.findByName(dto.name);
    if (existing) {
      throw new ConflictException(`Permission template "${dto.name}" already exists.`);
    }

    const created = await this.permissionTemplatesRepository.create(dto);
    this.broadcastPermissionUpdate('template_created', { templateId: created?.id });
    return created;
  }

  async findAllTemplates(query: PermissionTemplateQueryDto) {
    return this.permissionTemplatesRepository.findAll(query);
  }

  async findTemplateById(id: string) {
    const tpl = await this.permissionTemplatesRepository.findById(id);
    if (!tpl) {
      throw new NotFoundException(`Permission template with ID "${id}" not found.`);
    }
    return tpl;
  }

  async updateTemplate(id: string, dto: UpdatePermissionTemplateDto) {
    await this.findTemplateById(id);

    if (dto.name) {
      const existing = await this.permissionTemplatesRepository.findByName(dto.name);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Permission template "${dto.name}" already exists.`);
      }
    }

    const updated = await this.permissionTemplatesRepository.update(id, dto);
    this.broadcastPermissionUpdate('template_updated', { templateId: id });
    return updated;
  }

  async removeTemplate(id: string) {
    await this.findTemplateById(id);
    const removed = await this.permissionTemplatesRepository.remove(id);
    this.broadcastPermissionUpdate('template_deleted', { templateId: id });
    return removed;
  }

  async duplicateTemplate(id: string) {
    const original = await this.findTemplateById(id);
    let copyName = `${original.name} (Copy)`;
    let suffix = 2;
    while (await this.permissionTemplatesRepository.findByName(copyName)) {
      copyName = `${original.name} (Copy ${suffix})`;
      suffix += 1;
    }

    const created = await this.permissionTemplatesRepository.create({
      name: copyName,
      description: original.description,
      color: original.color,
      status: StatusEnum.ACTIVE,
      usersAssigned: 0,
      createdBy: original.createdBy || 'Super Admin',
      modules: original.modules as any[],
    });
    this.broadcastPermissionUpdate('template_created', { templateId: created?.id });
    return created;
  }
}
