import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { MastersService } from '../services/masters.service';
import { PrismaService } from '../../../../database/prisma.service';

describe('MastersService - Course Setup Wizard & Masters Management', () => {
  let service: MastersService;

  const mockRecords: any[] = [];

  const mockPrismaService = {
    masterRecord: {
      findMany: jest.fn().mockImplementation(async (args?: any) => {
        let results = [...mockRecords];
        if (args?.where) {
          if (args.where.category) {
            results = results.filter((r) => r.category === args.where.category);
          }
          if (args.where.branch) {
            results = results.filter(
              (r) => r.branch === args.where.branch || r.branch === 'All Branches'
            );
          }
          if (Array.isArray(args.where.OR)) {
            const orBranches = args.where.OR.map((o: any) => o.branch).filter(Boolean);
            if (orBranches.length > 0) {
              results = results.filter((r) => orBranches.includes(r.branch));
            }
          }
        }
        return results;
      }),
      count: jest.fn().mockImplementation(async (args?: any) => {
        let results = [...mockRecords];
        if (args?.where) {
          if (args.where.category) {
            results = results.filter((r) => r.category === args.where.category);
          }
        }
        return results.length;
      }),
      findUnique: jest.fn().mockImplementation(async ({ where }: any) => {
        return mockRecords.find((r) => r.id === where.id) || null;
      }),
      findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
        return mockRecords.find((r) => {
          if (where.id && r.id === where.id) return true;
          if (where.code && r.code === where.code) return true;
          return false;
        }) || null;
      }),
      create: jest.fn().mockImplementation(async ({ data }: any) => {
        const newRecord = {
          id: data.id || `mr-${Date.now()}-${Math.random()}`,
          category: data.category,
          name: data.name,
          code: data.code,
          branch: data.branch || 'All Branches',
          status: data.status || 'Active',
          payload: data.payload,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        mockRecords.push(newRecord);
        return newRecord;
      }),
      update: jest.fn().mockImplementation(async ({ where, data }: any) => {
        const index = mockRecords.findIndex((r) => r.id === where.id);
        if (index === -1) throw new Error('Record not found');
        mockRecords[index] = {
          ...mockRecords[index],
          name: data.name !== undefined ? data.name : mockRecords[index].name,
          code: data.code !== undefined ? data.code : mockRecords[index].code,
          status: data.status !== undefined ? data.status : mockRecords[index].status,
          branch: data.branch !== undefined ? data.branch : mockRecords[index].branch,
          payload: data.payload !== undefined ? data.payload : mockRecords[index].payload,
          updatedAt: new Date(),
        };
        return mockRecords[index];
      }),
      delete: jest.fn().mockImplementation(async ({ where }: any) => {
        const index = mockRecords.findIndex((r) => r.id === where.id);
        if (index === -1) throw new Error('Record not found');
        const deleted = mockRecords.splice(index, 1)[0];
        return deleted;
      }),
      deleteMany: jest.fn().mockImplementation(async ({ where }: any) => {
        const count = mockRecords.length;
        if (where.id) {
          const index = mockRecords.findIndex((r) => r.id === where.id);
          if (index !== -1) mockRecords.splice(index, 1);
        } else if (where.OR) {
          const ids = where.OR.map((o: any) => o.id || o.code).filter(Boolean);
          for (let i = mockRecords.length - 1; i >= 0; i--) {
            if (ids.includes(mockRecords[i].id) || ids.includes(mockRecords[i].code)) {
              mockRecords.splice(i, 1);
            }
          }
        }
        return { count: count - mockRecords.length };
      }),
    },
  };

  beforeEach(async () => {
    mockRecords.length = 0;
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MastersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<MastersService>(MastersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('1. Course Setup Wizard & Persistence', () => {
    it('should save a valid course setup with all components atomically', async () => {
      const wizardData = {
        isDraft: false,
        course: {
          name: 'Master of Business Administration',
          code: 'MBA-2026',
          department: 'Management Studies',
          duration: '2 Years',
          description: 'Premier business management program',
          status: 'Active',
          branch: 'Main Campus',
        },
        specializations: [
          { name: 'Finance and Marketing', code: 'MBA-FM', status: 'Active' },
          { name: 'Business Analytics', code: 'MBA-BA', status: 'Active' },
        ],
        academicYear: {
          academicYear: '2026-27',
          startDate: '2026-06-01',
          endDate: '2027-05-31',
          isCurrent: true,
          status: 'ACTIVE',
        },
        batches: [
          {
            name: 'MBA 2026-27 Batch A',
            code: 'MBA-26-A',
            specialization: 'Finance and Marketing',
            capacity: 60,
            status: 'Active',
          },
        ],
        feeStructure: {
          totalFee: 150000,
          feeItems: [
            { name: 'Tuition Fee', amount: 120000 },
            { name: 'Registration Fee', amount: 30000 },
          ],
          installments: [
            { name: '1st Installment', amount: 75000, dueDate: '2026-06-15' },
            { name: '2nd Installment', amount: 75000, dueDate: '2026-11-15' },
          ],
        },
      };

      const result = await service.saveCourseWizardSetup(wizardData);

      expect(result.success).toBe(true);
      expect(result.isDraft).toBe(false);
      expect(result.course).toBeDefined();
      expect(result.course.name).toBe('Master of Business Administration');
      expect(result.course.code).toBe('MBA-2026');
      expect(result.course.status).toBe('Active');

      // Verify that database records were created
      const courseRecords = mockRecords.filter((r) => r.category === 'courses');
      expect(courseRecords.length).toBe(1);
      expect(courseRecords[0].name).toBe('Master of Business Administration');

      const specRecords = mockRecords.filter((r) => r.category === 'specializations');
      expect(specRecords.length).toBe(2);

      const batchRecords = mockRecords.filter((r) => r.category === 'batches');
      expect(batchRecords.length).toBe(1);

      const feeRecords = mockRecords.filter((r) => r.category === 'fee-structures');
      expect(feeRecords.length).toBe(1);
    });

    it('should save a course as Draft when isDraft is true', async () => {
      const draftData = {
        isDraft: true,
        course: {
          name: 'Doctor of Philosophy in Computer Science',
          code: 'PHD-CS',
          department: 'Engineering & Technology',
          duration: '3 Years',
          status: 'Active',
          branch: 'Main Campus',
        },
        specializations: [],
        batches: [],
      };

      const result = await service.saveCourseWizardSetup(draftData);

      expect(result.success).toBe(true);
      expect(result.isDraft).toBe(true);
      expect(result.course.status).toBe('Draft');

      const courseRecord = mockRecords.find((r) => r.category === 'courses');
      expect(courseRecord.status).toBe('Draft');
      expect(courseRecord.payload.status).toBe('Draft');
    });

    it('should throw BadRequestException when creating a new course with an existing duplicate code', async () => {
      // First save
      await service.saveCourseWizardSetup({
        course: { name: 'MCA', code: 'MCA-01', department: 'Computer Science', duration: '2 Years' },
      });

      // Second save with same code and no id -> duplicate code rejected
      await expect(
        service.saveCourseWizardSetup({
          course: { name: 'Master of Computer Applications', code: 'MCA-01', department: 'Computer Applications', duration: '2 Years' },
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should update course and prevent duplicate specializations when editing with course.id', async () => {
      const saved = await service.saveCourseWizardSetup({
        course: { name: 'MCA', code: 'MCA-02', department: 'Computer Science', duration: '2 Years' },
        specializations: [{ name: 'Cloud Computing', code: 'CC' }],
      });

      // Second save passing course.id and the same specialization
      const updated = await service.saveCourseWizardSetup({
        course: { id: saved.course.id, name: 'Master of Computer Applications', code: 'MCA-02', department: 'Computer Applications', duration: '2 Years' },
        specializations: [{ name: 'Cloud Computing', code: 'CC' }],
      });

      expect(updated.course.name).toBe('Master of Computer Applications');
      const specs = mockRecords.filter((r) => r.category === 'specializations');
      expect(specs.length).toBe(1);
    });

    it('should reject course setup with missing course name or code', async () => {
      await expect(
        service.saveCourseWizardSetup({
          course: { name: '', code: '' },
        })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('2. Courses Master Directory & Status Calculation', () => {
    beforeEach(async () => {
      // Seed 3 courses with different configuration states
      // Course 1: Fully configured -> Ready
      await service.saveCourseWizardSetup({
        isDraft: false,
        course: { name: 'MBA', code: 'MBA', department: 'Management', duration: '2 Years', status: 'Active' },
        specializations: [{ name: 'HR', code: 'HR' }],
        academicYear: { academicYear: '2026-27' },
        batches: [{ name: 'MBA Batch 1', code: 'MBA-B1' }],
        feeStructure: { totalFee: 100000, feeItems: [{ name: 'Tuition', amount: 100000 }] },
      });

      // Course 2: Incomplete (no batches or fee) -> Setup Incomplete
      await service.saveCourseWizardSetup({
        isDraft: false,
        course: { name: 'BBA', code: 'BBA', department: 'Management', duration: '3 Years', status: 'Active' },
      });

      // Course 3: Draft -> Draft
      await service.saveCourseWizardSetup({
        isDraft: true,
        course: { name: 'Executive MBA', code: 'EMBA', department: 'Management', duration: '1 Year' },
      });
    });

    it('should return enriched courses directory with accurate summary metrics', async () => {
      const directory = await service.getCoursesDirectory();

      expect(directory.summary.totalCourses).toBe(3);
      expect(directory.summary.activeCourses).toBe(2);
      expect(directory.summary.readyToPublish).toBe(1);
      expect(directory.summary.setupIncomplete).toBe(1);

      const mba = directory.courses.find((c: any) => c.code === 'MBA');
      expect(mba.configStatus).toBe('Ready');
      expect(mba.specializationsCount).toBe(1);
      expect(mba.feeStructureConfigured).toBe(true);

      const bba = directory.courses.find((c: any) => c.code === 'BBA');
      expect(bba.configStatus).toBe('Setup Incomplete');

      const emba = directory.courses.find((c: any) => c.code === 'EMBA');
      expect(emba.configStatus).toBe('Draft');
    });

    it('should filter courses by branch for strict branch isolation', async () => {
      // Add a branch-specific course
      await service.saveCourseWizardSetup({
        course: { name: 'B.Tech East', code: 'BTECH-E', department: 'Engineering', branch: 'East Campus', status: 'Active' },
      });

      const eastDirectory = await service.getCoursesDirectory('East Campus');
      const btech = eastDirectory.courses.find((c: any) => c.code === 'BTECH-E');
      expect(btech).toBeDefined();

      const westDirectory = await service.getCoursesDirectory('West Campus');
      const btechInWest = westDirectory.courses.find((c: any) => c.code === 'BTECH-E');
      expect(btechInWest).toBeUndefined();
    });
  });

  describe('3. Course Details & Academic Checklist', () => {
    it('should return complete course details with matched relationships and checklist', async () => {
      await service.saveCourseWizardSetup({
        course: { name: 'MCA', code: 'MCA', department: 'Computer Science', duration: '2 Years', status: 'Active' },
        specializations: [
          { name: 'AI & Machine Learning', code: 'AI-ML' },
          { name: 'Cloud Computing', code: 'CC' },
        ],
        academicYear: { academicYear: '2026-27' },
        batches: [{ name: 'MCA 2026 Batch 1', code: 'MCA-01' }],
        feeStructure: { totalFee: 120000, feeItems: [{ name: 'Tuition Fee', amount: 120000 }] },
      });

      const details = await service.getCourseDetails('MCA');

      expect(details.course.name).toBe('MCA');
      expect(details.specializations.length).toBe(2);
      expect(details.feeStructures.length).toBe(1);
      expect(details.checklist).toBeInstanceOf(Array);
      expect(details.checklist.every((item: any) => item.complete)).toBe(true);
      expect(details.configStatus).toBe('Ready');
      expect(details.activityHistory.length).toBeGreaterThan(0);
    });

    it('should throw NotFoundException for non-existent course', async () => {
      await expect(service.getCourseDetails('NON_EXISTENT_ID')).rejects.toThrow(NotFoundException);
    });
  });

  describe('4. Preserving Global Master Tab Operations', () => {
    it('should manage departments independently via getMasterItems and createMasterItem', async () => {
      const newDept = await service.createMasterItem('departments', {
        name: 'Aerospace Engineering',
        code: 'AERO',
        head: 'Dr. APJ',
        status: 'Active',
      });

      expect(newDept.name).toBe('Aerospace Engineering');

      const items = await service.getMasterItems('departments');
      expect(items.some((d: any) => d.code === 'AERO')).toBe(true);
    });

    it('should update and delete master records without affecting other categories', async () => {
      const leadSource = await service.createMasterItem('lead-sources', {
        name: 'LinkedIn Sponsored Ad',
        sourceType: 'Digital',
        status: 'Active',
      });

      const updated = await service.updateMasterItem('lead-sources', leadSource.id, {
        name: 'LinkedIn Ads 2026',
      });
      expect(updated.name).toBe('LinkedIn Ads 2026');

      const deleted = await service.deleteMasterItem('lead-sources', leadSource.id);
      expect(deleted.success).toBe(true);

      const remaining = await service.getMasterItems('lead-sources');
      expect(remaining.find((s: any) => s.id === leadSource.id)).toBeUndefined();
    });
  });
});
