import { Injectable, NotFoundException, ConflictException, Optional } from '@nestjs/common';
import { UsersRepository } from '../repositories/users.repository';
import { StatusEnum } from '@prisma/client';
import { NotificationGateway } from '../../../../websocket/notification.gateway';

@Injectable()
export class UsersService {
  constructor(
    private readonly repository: UsersRepository,
    @Optional() private readonly notificationGateway?: NotificationGateway,
  ) {}

  private notifyPermissionsChanged(userId: string, reason: string, extra?: Record<string, any>) {
    try {
      this.notificationGateway?.sendToUser(userId, 'permissions:updated', {
        userId,
        reason,
        timestamp: new Date().toISOString(),
        ...extra,
      });
    } catch {
      // Non-blocking notification
    }
  }

  async findByEmail(email: string) {
    return this.repository.findByEmail(email);
  }

  async findById(id: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    let user = null;
    if (isUuid) {
      user = await this.repository.findById(id);
    }
    if (!user) {
      user = (await this.repository.findByEmail(id)) || (await this.repository.findByEmployeeCode(id));
    }
    if (!user) {
      throw new NotFoundException(`User with ID or email ${id} not found`);
    }
    return user;
  }

  async create(data: {
    organizationId?: string;
    branchId?: string;
    permissionTemplateId?: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    mobile: string;
    email: string;
    password?: string;
    designation?: string;
    roleTemplate?: string;
    role?: string;
    institutionName?: string;
    joiningDate?: Date;
    profilePhoto?: string;
    customPermissions?: any;
    status?: StatusEnum;
  }) {
    // Check email unique
    const existingEmail = await this.repository.findByEmail(data.email);
    if (existingEmail) {
      throw new ConflictException(`User with email ${data.email} already exists`);
    }

    // Check employee code unique
    const existingCode = await this.repository.findByEmployeeCode(data.employeeCode);
    if (existingCode) {
      throw new ConflictException(`User with employee code ${data.employeeCode} already exists`);
    }

    const createdUser = await this.repository.create({
      ...data,
      status: data.status || StatusEnum.ACTIVE,
    });
    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'user.created',
        entity: 'user',
        organizationId: createdUser.organizationId,
        branchId: createdUser.branchId,
        data: { id: createdUser.id, email: createdUser.email, name: `${createdUser.firstName} ${createdUser.lastName}` },
      });
    } catch {}
    return createdUser;
  }

  async update(
    id: string,
    data: any,
  ) {
    const existingUser = await this.findById(id);
    const targetId = existingUser.id;

    if (data.email && data.email.toLowerCase() !== existingUser.email.toLowerCase()) {
      const existingEmail = await this.repository.findByEmail(data.email);
      if (existingEmail && existingEmail.id !== targetId) {
        throw new ConflictException(`User with email ${data.email} already exists`);
      }
    }

    if (data.employeeCode && data.employeeCode !== existingUser.employeeCode) {
      const existingCode = await this.repository.findByEmployeeCode(data.employeeCode);
      if (existingCode && existingCode.id !== targetId) {
        throw new ConflictException(`User with employee code ${data.employeeCode} already exists`);
      }
    }

    // Strip any extra frontend-only fields that Prisma doesn't know about
    const allowedFields = new Set([
      'organizationId', 'branchId', 'permissionTemplateId', 'employeeCode',
      'firstName', 'lastName', 'mobile', 'email', 'password', 'designation',
      'roleTemplate', 'joiningDate', 'profilePhoto', 'customPermissions', 'status',
    ]);
    const sanitizedData: any = {};
    for (const key of Object.keys(data)) {
      if (allowedFields.has(key) && (data as any)[key] !== undefined) {
        sanitizedData[key] = (data as any)[key];
      }
    }

    const updated = await this.repository.update(targetId, sanitizedData);
    if (
      'customPermissions' in sanitizedData ||
      'permissionTemplateId' in sanitizedData ||
      'designation' in sanitizedData ||
      'roleTemplate' in sanitizedData ||
      'status' in sanitizedData
    ) {
      this.notifyPermissionsChanged(targetId, 'user_updated', { status: sanitizedData.status });
    }
    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'user.updated',
        entity: 'user',
        organizationId: updated.organizationId,
        branchId: updated.branchId,
        data: { id: updated.id, email: updated.email },
      });
    } catch {}
    return updated;
  }

  async updateUserPermissions(id: string, customPermissions: any) {
    const existing = await this.findById(id);
    const updated = await this.repository.updateCustomPermissions(existing.id, customPermissions);
    this.notifyPermissionsChanged(existing.id, 'custom_permissions_updated');
    return updated;
  }

  async resetUserPermissions(id: string) {
    const existing = await this.findById(id);
    const updated = await this.repository.resetCustomPermissions(existing.id);
    this.notifyPermissionsChanged(existing.id, 'permissions_reset');
    return updated;
  }

  async assignTemplateToUser(id: string, permissionTemplateId: string) {
    const existing = await this.findById(id);
    const updated = await this.repository.assignPermissionTemplate(existing.id, permissionTemplateId);
    this.notifyPermissionsChanged(existing.id, 'template_assigned', { permissionTemplateId });
    return updated;
  }

  async findAll(params: {
    organizationId?: string;
    branchId?: string;
    permissionTemplateId?: string;
    status?: StatusEnum;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    return this.repository.findAll(params);
  }

  async findActiveCounselors(params: { organizationId?: string; branchId?: string }) {
    return this.repository.findActiveCounselors(params);
  }

  async getUserSessions(id: string) {
    await this.findById(id);
    return this.repository.getUserSessions(id);
  }

  async getUserActivityLogs(id: string) {
    await this.findById(id);
    return this.repository.getUserActivityLogs(id);
  }

  async getAllActivityLogs(branchId?: string) {
    return this.repository.getAllActivityLogs(branchId);
  }

  async createActivityLog(data: { userId: string; action: string; details: string; ipAddress?: string }) {
    return this.repository.createActivityLog(data);
  }

  async getUserDocuments(id: string) {
    await this.findById(id);
    return this.repository.getUserDocuments(id);
  }

  async getUserAssignedData(id: string) {
    await this.findById(id);
    return this.repository.getUserAssignedData(id);
  }

  async remove(id: string) {
    const isUuid = (val?: string) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));
    let targetId = id;

    if (!isUuid(id)) {
      const existing = (await this.repository.findByEmail(id)) || (await this.repository.findByEmployeeCode(id));
      if (existing) {
        targetId = existing.id;
      } else {
        return { success: true };
      }
    }

    const user = await this.repository.findById(targetId).catch(() => null);
    if (!user) {
      return { success: true };
    }

    const res = await this.repository.delete(targetId);
    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'user.deleted',
        entity: 'user',
        organizationId: user.organizationId,
        branchId: user.branchId,
        data: { id: user.id },
      });
    } catch {}
    return res;
  }
}
