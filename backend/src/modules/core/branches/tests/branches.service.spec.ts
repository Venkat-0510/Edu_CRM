import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { NotFoundException } from '@nestjs/common';
import { BranchesService } from '../services/branches.service';
import { BranchesRepository } from '../repositories/branches.repository';

describe('BranchesService', () => {
  let service: BranchesService;
  let repository: BranchesRepository;
  let cache: any;

  const validUuid = '12345678-1234-1234-1234-123456789abc';

  const mockBranch = {
    id: validUuid,
    organizationId: 'org-uuid',
    branchCode: 'B001',
    branchName: 'Branch 1',
    email: 'b001@org.com',
    mobile: '1234567890',
    status: 'ACTIVE',
  };

  const mockRepository = {
    create: jest.fn().mockResolvedValue(mockBranch),
    findAll: jest.fn().mockResolvedValue({ items: [mockBranch], total: 1 }),
    findOne: jest.fn().mockResolvedValue(mockBranch),
    findByCode: jest.fn().mockResolvedValue(null),
    update: jest.fn().mockResolvedValue(mockBranch),
    delete: jest.fn().mockResolvedValue(mockBranch),
  };

  const mockCache = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(null),
    del: jest.fn().mockResolvedValue(null),
    store: {
      keys: jest.fn().mockResolvedValue([]),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BranchesService,
        { provide: BranchesRepository, useValue: mockRepository },
        { provide: CACHE_MANAGER, useValue: mockCache },
      ],
    }).compile();

    service = module.get<BranchesService>(BranchesService);
    repository = module.get<BranchesRepository>(BranchesRepository);
    cache = module.get(CACHE_MANAGER);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a branch successfully', async () => {
      const createDto = {
        organizationId: 'org-uuid',
        branchCode: 'B001',
        branchName: 'Branch 1',
      };

      const result = await service.create(createDto);

      expect(repository.findByCode).toHaveBeenCalledWith('B001', 'org-uuid');
      expect(repository.create).toHaveBeenCalledWith({ ...createDto, createdBy: undefined });
      expect(result).toEqual(mockBranch);
    });

    it('should return existing branch if branch code already exists', async () => {
      mockRepository.findByCode.mockResolvedValueOnce(mockBranch);

      const createDto = {
        organizationId: 'org-uuid',
        branchCode: 'B001',
        branchName: 'Branch 1',
      };

      const result = await service.create(createDto);
      expect(result).toEqual(mockBranch);
    });
  });

  describe('findAll', () => {
    it('should query repository to fetch branches', async () => {
      const query = { page: 1, limit: 10 };
      const repoResponse = { items: [mockBranch], total: 1 };
      mockRepository.findAll.mockResolvedValueOnce(repoResponse);

      const result = await service.findAll(query);

      expect(repository.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(repoResponse);
    });
  });

  describe('findOne', () => {
    it('should return cached branch if present', async () => {
      mockCache.get.mockResolvedValueOnce(mockBranch);

      const result = await service.findOne(validUuid);

      expect(mockCache.get).toHaveBeenCalledWith(`branch:${validUuid}`);
      expect(repository.findOne).not.toHaveBeenCalled();
      expect(result).toEqual(mockBranch);
    });

    it('should query repo and cache if not in cache', async () => {
      mockCache.get.mockResolvedValueOnce(null);
      mockRepository.findOne.mockResolvedValueOnce(mockBranch);

      const result = await service.findOne(validUuid);

      expect(repository.findOne).toHaveBeenCalledWith(validUuid);
      expect(mockCache.set).toHaveBeenCalledWith(`branch:${validUuid}`, mockBranch);
      expect(result).toEqual(mockBranch);
    });

    it('should throw NotFoundException if branch not found', async () => {
      mockCache.get.mockResolvedValueOnce(null);
      mockRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a branch successfully', async () => {
      const updateDto = { branchName: 'Updated Branch Name' };
      mockCache.get.mockResolvedValueOnce(mockBranch);

      const result = await service.update(validUuid, updateDto);

      expect(repository.update).toHaveBeenCalledWith(validUuid, { ...updateDto, updatedBy: undefined });
      expect(mockCache.del).toHaveBeenCalledWith(`branch:${validUuid}`);
      expect(result).toEqual(mockBranch);
    });
  });

  describe('remove', () => {
    it('should delete a branch successfully', async () => {
      await service.remove(validUuid);

      expect(repository.delete).toHaveBeenCalledWith(validUuid);
      expect(mockCache.del).toHaveBeenCalledWith(`branch:${validUuid}`);
    });
  });
});
