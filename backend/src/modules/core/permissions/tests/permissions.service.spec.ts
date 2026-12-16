import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PermissionsService } from '../services/permissions.service';
import { SystemModulesRepository } from '../repositories/system-modules.repository';
import { PermissionsRepository } from '../repositories/permissions.repository';
import { PermissionTemplatesRepository } from '../repositories/permission-templates.repository';
import { StatusEnum } from '@prisma/client';

describe('PermissionsService', () => {
  let service: PermissionsService;
  let systemModulesRepository: any;
  let permissionsRepository: any;
  let permissionTemplatesRepository: any;

  const mockModule = {
    id: 'mod-uuid-1',
    name: 'Dashboard',
    subText: 'Dashboard overview',
    icon: 'LayoutDashboard',
    isSystem: true,
    status: StatusEnum.ACTIVE,
    roleUsage: 5,
    permissions: [],
  };

  const mockPermission = {
    id: 'perm-uuid-1',
    moduleId: 'mod-uuid-1',
    name: 'View Dashboard',
    actionKey: 'dashboard.view',
    description: 'Allows viewing dashboard',
    isDefault: true,
    status: StatusEnum.ACTIVE,
  };

  const mockTemplate = {
    id: 'tpl-uuid-1',
    name: 'Branch Admin',
    description: 'Full branch access',
    color: '#635BFF',
    status: StatusEnum.ACTIVE,
    totalModules: 4,
    usersAssigned: 8,
    createdBy: 'Super Admin',
    modules: [],
  };

  beforeEach(async () => {
    systemModulesRepository = {
      create: jest.fn().mockResolvedValue(mockModule),
      findAll: jest.fn().mockResolvedValue({ items: [mockModule], total: 1 }),
      findById: jest.fn().mockResolvedValue(mockModule),
      findByName: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({ ...mockModule, name: 'Updated Module' }),
      remove: jest.fn().mockResolvedValue({ ...mockModule, status: StatusEnum.DELETED }),
    };

    permissionsRepository = {
      create: jest.fn().mockResolvedValue(mockPermission),
      findByModuleId: jest.fn().mockResolvedValue([mockPermission]),
      findById: jest.fn().mockResolvedValue(mockPermission),
      findByActionKey: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({ ...mockPermission, name: 'Updated Perm' }),
      remove: jest.fn().mockResolvedValue({ ...mockPermission, status: StatusEnum.DELETED }),
    };

    permissionTemplatesRepository = {
      create: jest.fn().mockResolvedValue(mockTemplate),
      findAll: jest.fn().mockResolvedValue({ items: [mockTemplate], total: 1 }),
      findById: jest.fn().mockResolvedValue(mockTemplate),
      findByName: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({ ...mockTemplate, name: 'Updated Template' }),
      remove: jest.fn().mockResolvedValue({ ...mockTemplate, status: StatusEnum.DELETED }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsService,
        { provide: SystemModulesRepository, useValue: systemModulesRepository },
        { provide: PermissionsRepository, useValue: permissionsRepository },
        { provide: PermissionTemplatesRepository, useValue: permissionTemplatesRepository },
      ],
    }).compile();

    service = module.get<PermissionsService>(PermissionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createModule', () => {
    it('should create a system module successfully', async () => {
      const dto = { name: 'Leads', subText: 'Lead management' };
      const result = await service.createModule(dto);
      expect(systemModulesRepository.findByName).toHaveBeenCalledWith('Leads');
      expect(systemModulesRepository.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(mockModule);
    });

    it('should throw ConflictException if module name already exists', async () => {
      systemModulesRepository.findByName.mockResolvedValueOnce(mockModule);
      await expect(service.createModule({ name: 'Dashboard' })).rejects.toThrow(ConflictException);
    });
  });

  describe('createTemplate', () => {
    it('should create a permission template successfully', async () => {
      const dto = { name: 'Counselor', description: 'Counselor role', modules: [] };
      const result = await service.createTemplate(dto);
      expect(permissionTemplatesRepository.findByName).toHaveBeenCalledWith('Counselor');
      expect(permissionTemplatesRepository.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(mockTemplate);
    });

    it('should throw ConflictException if template name already exists', async () => {
      permissionTemplatesRepository.findByName.mockResolvedValueOnce(mockTemplate);
      await expect(service.createTemplate({ name: 'Branch Admin', modules: [] })).rejects.toThrow(ConflictException);
    });
  });

  describe('duplicateTemplate', () => {
    it('should duplicate a template', async () => {
      const result = await service.duplicateTemplate('tpl-uuid-1');
      expect(permissionTemplatesRepository.findById).toHaveBeenCalledWith('tpl-uuid-1');
      expect(permissionTemplatesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Branch Admin (Copy)',
        }),
      );
      expect(result).toEqual(mockTemplate);
    });
  });

  describe('removeTemplate', () => {
    it('should delete a template', async () => {
      const result = await service.removeTemplate('tpl-uuid-1');
      expect(permissionTemplatesRepository.findById).toHaveBeenCalledWith('tpl-uuid-1');
      expect(permissionTemplatesRepository.remove).toHaveBeenCalledWith('tpl-uuid-1');
      expect(result.status).toBe(StatusEnum.DELETED);
    });
  });
});
