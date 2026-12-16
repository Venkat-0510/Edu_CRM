import { Injectable, NotFoundException, ConflictException, Inject, Optional } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { BranchesRepository } from '../repositories/branches.repository';
import { CreateBranchDto } from '../dto/create-branch.dto';
import { UpdateBranchDto } from '../dto/update-branch.dto';
import { BranchQueryDto } from '../dto/branch-query.dto';
import { NotificationGateway } from '../../../../websocket/notification.gateway';

@Injectable()
export class BranchesService {
  constructor(
    private readonly repository: BranchesRepository,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Optional() private readonly notificationGateway?: NotificationGateway,
  ) {}

  private getCacheKey(id: string): string {
    return `branch:${id}`;
  }

  private async invalidateListCache() {
    // List caching is currently not enabled.
    // Individual branch cache entries are invalidated explicitly.
  }


  async create(createBranchDto: any, createdBy?: string) {
    const rawDto = createBranchDto || {};
    const branchCode = rawDto.branchCode || rawDto.code || `BR-${Math.floor(100 + Math.random() * 900)}`;
    const branchName = rawDto.branchName || rawDto.name || "New Branch";

    let organizationId = rawDto.organizationId;
    if (!organizationId) {
      const org = await this.repository.findFirstOrganization();
      if (org) {
        organizationId = org.id;
      } else {
        const createdOrg = await this.repository.createDefaultOrganization();
        organizationId = createdOrg.id;
      }
    }

    const payload = {
      ...rawDto,
      organizationId,
      branchCode,
      branchName,
      createdBy,
    };

    const existingBranch = await this.repository.findByCode(
      branchCode,
      organizationId,
    );
    if (existingBranch) {
      return existingBranch;
    }

    const branch = await this.repository.create(payload);
    await this.invalidateListCache();
    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'branch.created',
        entity: 'branch',
        organizationId: branch.organizationId,
        branchId: branch.id,
        data: branch,
      });
    } catch {}
    return branch;
  }

  async findAll(query: BranchQueryDto): Promise<{ items: any[]; total: number }> {
    return this.repository.findAll(query);
  }

  async findOne(id: string) {
    const cacheKey = this.getCacheKey(id);
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    const branch = await this.repository.findOne(id);
    if (!branch) {
      throw new NotFoundException(`Branch with ID ${id} not found`);
    }

    await this.cacheManager.set(cacheKey, branch);
    return branch;
  }

  async update(id: string, updateBranchDto: UpdateBranchDto, updatedBy?: string) {
    await this.findOne(id);

    if (updateBranchDto.branchCode) {
      const existing = await this.repository.findOne(id);
      const orgId = updateBranchDto.organizationId || existing.organizationId;
      const branchByCode = await this.repository.findByCode(
        updateBranchDto.branchCode,
        orgId,
      );
      if (branchByCode && branchByCode.id !== id) {
        throw new ConflictException(
          `Branch with code ${updateBranchDto.branchCode} already exists in this organization`,
        );
      }
    }

    const updated = await this.repository.update(id, { ...updateBranchDto, updatedBy });
    
    await this.cacheManager.del(this.getCacheKey(id));
    await this.invalidateListCache();

    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'branch.updated',
        entity: 'branch',
        organizationId: updated?.organizationId,
        branchId: updated?.id || id,
        data: updated,
      });
    } catch {}

    return updated;
  }

  async remove(id: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    let targetOrgId: string | undefined;
    if (isUuid) {
      const existing = await this.repository.findOne(id).catch(() => null);
      targetOrgId = existing?.organizationId;
      await this.repository.delete(id).catch(() => null);
    }
    await this.cacheManager.del(this.getCacheKey(id)).catch(() => null);
    await this.invalidateListCache();

    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'branch.deleted',
        entity: 'branch',
        organizationId: targetOrgId,
        branchId: id,
        data: { id },
      });
    } catch {}
  }

  async exportToExcel(organizationId?: string): Promise<Buffer> {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'V-TECH CRM';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Branches', {
      pageSetup: { fitToPage: true, orientation: 'landscape' },
    });

    // Column definitions
    sheet.columns = [
      { header: 'Branch Code',    key: 'branchCode',      width: 16 },
      { header: 'Branch Name',    key: 'branchName',      width: 30 },
      { header: 'Type',           key: 'type',            width: 16 },
      { header: 'Status',         key: 'status',          width: 12 },
      { header: 'Email',          key: 'email',           width: 30 },
      { header: 'Mobile',         key: 'mobile',          width: 16 },
      { header: 'Alternate Mobile', key: 'alternateMobile', width: 18 },
      { header: 'Website',        key: 'website',         width: 30 },
      { header: 'Address Line 1', key: 'addressLine1',    width: 30 },
      { header: 'Address Line 2', key: 'addressLine2',    width: 24 },
      { header: 'City',           key: 'city',            width: 16 },
      { header: 'District',       key: 'district',        width: 16 },
      { header: 'State',          key: 'state',           width: 16 },
      { header: 'Country',        key: 'country',         width: 14 },
      { header: 'Pincode',        key: 'pincode',         width: 12 },
      { header: 'Manager Name',   key: 'managerName',     width: 24 },
      { header: 'Manager Email',  key: 'managerEmail',    width: 30 },
      { header: 'Manager Mobile', key: 'managerMobile',   width: 18 },
      { header: 'Working Hours',  key: 'workingHours',    width: 20 },
      { header: 'Weekly Holidays',key: 'weeklyHolidays',  width: 24 },
      { header: 'Courses Offered',key: 'coursesOffered',  width: 30 },
      { header: 'Created At',     key: 'createdAt',       width: 20 },
    ];

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E3A5F' },
      };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top:    { style: 'thin', color: { argb: 'FF1E3A5F' } },
        bottom: { style: 'thin', color: { argb: 'FF1E3A5F' } },
      };
    });
    headerRow.height = 22;

    // Fetch all branches (no pagination limit) scoped to organization when provided
    const { items } = await this.repository.findAll({
      organizationId,
      limit: 10000,
    } as any);

    items.forEach((branch: any, idx: number) => {
      const row = sheet.addRow({
        branchCode:      branch.branchCode,
        branchName:      branch.branchName,
        type:            branch.type || '',
        status:          branch.status,
        email:           branch.email || '',
        mobile:          branch.mobile || '',
        alternateMobile: branch.alternateMobile || '',
        website:         branch.website || '',
        addressLine1:    branch.addressLine1 || '',
        addressLine2:    branch.addressLine2 || '',
        city:            branch.city || '',
        district:        branch.district || '',
        state:           branch.state || '',
        country:         branch.country || '',
        pincode:         branch.pincode || '',
        managerName:     branch.managerName || '',
        managerEmail:    branch.managerEmail || '',
        managerMobile:   branch.managerMobile || '',
        workingHours:    branch.workingHours || '',
        weeklyHolidays:  Array.isArray(branch.weeklyHolidays) ? branch.weeklyHolidays.join(', ') : '',
        coursesOffered:  Array.isArray(branch.coursesOffered) ? branch.coursesOffered.join(', ') : '',
        createdAt:       branch.createdAt ? new Date(branch.createdAt).toLocaleString() : '',
      });
      // Alternate row shading
      const bgColor = idx % 2 === 0 ? 'FFF5F7FA' : 'FFFFFFFF';
      row.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
        cell.font = { size: 10 };
        cell.alignment = { vertical: 'middle', wrapText: false };
      });
      row.height = 18;
    });

    // Auto-filter on header
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to:   { row: 1, column: sheet.columns.length },
    };

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
