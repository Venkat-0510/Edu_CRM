import { Test, TestingModule } from '@nestjs/testing';
import { BranchesController } from '../controllers/branches.controller';
import { BranchesService } from '../services/branches.service';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';

describe('BranchesController', () => {
  let controller: BranchesController;
  let service: BranchesService;

  const mockBranch = {
    id: 'branch-uuid',
    organizationId: 'org-uuid',
    branchCode: 'B001',
    branchName: 'Branch 1',
    email: 'b001@org.com',
    mobile: '1234567890',
    status: 'ACTIVE',
  };

  const mockService = {
    create: jest.fn().mockResolvedValue(mockBranch),
    findAll: jest.fn().mockResolvedValue({ items: [mockBranch], total: 1 }),
    findOne: jest.fn().mockResolvedValue(mockBranch),
    update: jest.fn().mockResolvedValue(mockBranch),
    remove: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BranchesController],
      providers: [{ provide: BranchesService, useValue: mockService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<BranchesController>(BranchesController);
    service = module.get<BranchesService>(BranchesService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a branch and return response wrapper', async () => {
      const createDto = {
        organizationId: 'org-uuid',
        branchCode: 'B001',
        branchName: 'Branch 1',
      };

      const req = { user: { organizationId: 'org-uuid' } } as any;
      const result = await controller.create(createDto, req);

      expect(service.create).toHaveBeenCalledWith(createDto);
      expect(result).toEqual({
        success: true,
        message: 'Branch created successfully',
        data: mockBranch,
      });
    });
  });

  describe('findAll', () => {
    it('should return list of branches and query pagination params', async () => {
      const query = { page: 1, limit: 10 };
      const req = { user: { organizationId: 'org-uuid' } } as any;
      const result = await controller.findAll(query, req);

      expect(service.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual({
        success: true,
        message: 'Branches retrieved successfully',
        data: {
          items: [mockBranch],
          total: 1,
          page: 1,
          limit: 10,
        },
      });
    });
  });

  describe('findOne', () => {
    it('should return a specific branch by id', async () => {
      const result = await controller.findOne('branch-uuid');

      expect(service.findOne).toHaveBeenCalledWith('branch-uuid');
      expect(result).toEqual({
        success: true,
        message: 'Branch retrieved successfully',
        data: mockBranch,
      });
    });
  });

  describe('update', () => {
    it('should update and return branch details', async () => {
      const updateDto = { branchName: 'Updated Name' };
      const result = await controller.update('branch-uuid', updateDto);

      expect(service.update).toHaveBeenCalledWith('branch-uuid', updateDto);
      expect(result).toEqual({
        success: true,
        message: 'Branch updated successfully',
        data: mockBranch,
      });
    });
  });

  describe('remove', () => {
    it('should delete a branch successfully', async () => {
      const result = await controller.remove('branch-uuid');

      expect(service.remove).toHaveBeenCalledWith('branch-uuid');
      expect(result).toEqual({
        success: true,
        message: 'Branch deleted successfully',
      });
    });
  });
});
