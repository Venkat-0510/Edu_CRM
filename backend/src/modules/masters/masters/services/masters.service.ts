import { Injectable, OnModuleInit, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';

export interface CourseMaster {
  id: string;
  name: string;
  code: string;
  department: string;
  duration: string;
  description?: string;
  status: 'Active' | 'Inactive';
  branch?: string;
  createdDate?: string;
}

export interface SpecializationMaster {
  id: string;
  name: string;
  code: string;
  course: string;
  description?: string;
  status: 'Active' | 'Inactive';
  branch?: string;
}

export interface DepartmentMaster {
  id: string;
  name: string;
  code: string;
  head: string;
  description?: string;
  status: 'Active' | 'Inactive';
  branch?: string;
}

export interface AcademicYearMaster {
  id: string;
  academicYear: string;
  course?: string;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'INACTIVE';
  isCurrent: boolean;
  branch?: string;
}

export interface BatchMaster {
  id: string;
  name: string;
  code: string;
  course: string;
  specialization?: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  capacity: number;
  status: 'Active' | 'Inactive';
  branch?: string;
}

export interface FeeItem {
  id: string;
  name: string;
  amount: number;
}

export interface InstallmentItem {
  id: string;
  name: string;
  amount: number;
  dueDate?: string;
}

export interface FeeStructureMaster {
  id: string;
  course: string;
  academicYear: string;
  totalFee: number;
  status: 'Active' | 'Inactive';
  branch?: string;
  feeItems: FeeItem[];
  installments: InstallmentItem[];
}

export interface LeadSourceMaster {
  id: string;
  name: string;
  description?: string;
  sourceType: 'Digital' | 'Offline' | 'Referral' | 'Direct';
  status: 'Active' | 'Inactive';
  branch?: string;
}

export interface TemplateMaster {
  id: string;
  name: string;
  channel: 'WhatsApp' | 'SMS' | 'Email';
  subject?: string;
  content: string;
  status: 'Active' | 'Inactive';
  branch?: string;
}

export interface HolidayMaster {
  id: string;
  name: string;
  date: string;
  type: 'National' | 'Festival' | 'Academic' | 'Regional';
  academicYear: string;
  branch: string;
  description?: string;
  status: 'Active' | 'Inactive';
}

export interface MasterOverviewStats {
  coursesCount: number;
  programTypesCount?: number;
  specializationsCount: number;
  departmentsCount?: number;
  academicYearsCount: number;
  batchesCount: number;
  feeStructuresCount: number;
  leadSourcesCount: number;
  templatesCount: number;
  holidaysCount: number;
  recentActivity: Array<{
    id: string;
    item: string;
    category: string;
    updatedBy: string;
    updatedAt: string;
  }>;
}

@Injectable()
export class MastersService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  private courses: CourseMaster[] = [];
  private programTypes: any[] = [];
  private specializations: SpecializationMaster[] = [];
  private departments: DepartmentMaster[] = [];
  private academicYears: AcademicYearMaster[] = [];
  private batches: BatchMaster[] = [];
  private feeStructures: FeeStructureMaster[] = [];
  private leadSources: LeadSourceMaster[] = [];
  private templates: TemplateMaster[] = [];
  private holidays: HolidayMaster[] = [];
  private recentActivity: any[] = [];

  async onModuleInit() {
    // Initial program types in-memory seed
    this.programTypes = [
      { id: 'pt-ug', name: 'Undergraduate (UG)', code: 'UG', level: 'Bachelor Degree', description: 'Undergraduate degree programs', status: 'Active', branch: 'V-TECH SOLUTIONS' },
      { id: 'pt-pg', name: 'Postgraduate (PG)', code: 'PG', level: 'Master Degree', description: 'Postgraduate master degree programs', status: 'Active', branch: 'V-TECH SOLUTIONS' },
      { id: 'pt-voc', name: 'Vocational Courses', code: 'VOC', level: 'Certification / Vocational', description: 'Short-term practical skill & IT certifications', status: 'Active', branch: 'V-TECH SOLUTIONS' },
    ];

    // Initial lead sources in-memory seed
    this.leadSources = [
      { id: 'ls-1', name: 'Meta Ads (Facebook & Instagram)', sourceType: 'Digital', description: 'Meta lead generation forms & campaigns', status: 'Active', branch: 'All Branches' },
      { id: 'ls-2', name: 'Google Ads & Search', sourceType: 'Digital', description: 'Google search & display ad inquiries', status: 'Active', branch: 'All Branches' },
      { id: 'ls-3', name: 'Website Inquiry Form', sourceType: 'Digital', description: 'Direct website landing page leads', status: 'Active', branch: 'All Branches' },
      { id: 'ls-4', name: 'Campus Walk-in', sourceType: 'Direct', description: 'Direct walk-in students and parents', status: 'Active', branch: 'All Branches' },
      { id: 'ls-5', name: 'Student Referral', sourceType: 'Referral', description: 'Current students and alumni recommendations', status: 'Active', branch: 'All Branches' },
      { id: 'ls-6', name: 'Education Fair & Expos', sourceType: 'Offline', description: 'College fairs, school exhibitions and seminars', status: 'Active', branch: 'All Branches' },
      { id: 'ls-7', name: 'WhatsApp Campaign', sourceType: 'Digital', description: 'WhatsApp broadcast inquiries', status: 'Active', branch: 'All Branches' },
      { id: 'ls-8', name: 'Inbound Call', sourceType: 'Direct', description: 'Direct telephonic inquiries', status: 'Active', branch: 'All Branches' },
    ];
  }

  // Overview Data
  async getOverview(branch?: string): Promise<MasterOverviewStats> {
    try {
      const b = branch && branch !== 'branch-all' && branch !== 'All Branches' ? branch : null;
      const whereBranch = b ? { OR: [{ branch: 'All Branches' }, { branch: b }] } : {};

      const [coursesCount, programTypesCount, specializationsCount, academicYearsCount, batchesCount, feeStructuresCount, leadSourcesCount, templatesCount, holidaysCount] = await Promise.all([
        this.prisma.masterRecord.count({ where: { category: 'courses', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'program-types', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'specializations', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'academic-years', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'batches', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'fee-structures', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'lead-sources', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'templates', ...whereBranch } }),
        this.prisma.masterRecord.count({ where: { category: 'holidays', ...whereBranch } }),
      ]);

      const dbActivity = await this.prisma.masterRecord.findMany({
        take: 10,
        orderBy: { updatedAt: 'desc' },
      });

      const recentActivity = dbActivity.length > 0
        ? dbActivity.map((rec) => ({
            id: rec.id,
            item: rec.name || 'Master Record',
            category: rec.category.toUpperCase(),
            updatedBy: 'Super Admin',
            updatedAt: rec.updatedAt ? new Date(rec.updatedAt).toLocaleTimeString() : 'Recently',
          }))
        : this.recentActivity;

      return {
        coursesCount: coursesCount > 0 ? coursesCount : this.courses.length,
        programTypesCount: programTypesCount > 0 ? programTypesCount : this.programTypes.length,
        specializationsCount: specializationsCount > 0 ? specializationsCount : this.specializations.length,
        departmentsCount: 0,
        academicYearsCount: academicYearsCount > 0 ? academicYearsCount : this.academicYears.length,
        batchesCount: batchesCount > 0 ? batchesCount : this.batches.length,
        feeStructuresCount: feeStructuresCount > 0 ? feeStructuresCount : this.feeStructures.length,
        leadSourcesCount: leadSourcesCount > 0 ? leadSourcesCount : this.leadSources.length,
        templatesCount: templatesCount > 0 ? templatesCount : this.templates.length,
        holidaysCount: holidaysCount > 0 ? holidaysCount : this.holidays.length,
        recentActivity,
      };
    } catch (e) {
      return {
        coursesCount: this.courses.length || 0,
        programTypesCount: this.programTypes.length || 0,
        specializationsCount: this.specializations.length || 0,
        departmentsCount: 0,
        academicYearsCount: this.academicYears.length || 0,
        batchesCount: this.batches.length || 0,
        feeStructuresCount: this.feeStructures.length || 0,
        leadSourcesCount: this.leadSources.length || 0,
        templatesCount: this.templates.length || 0,
        holidaysCount: this.holidays.length || 0,
        recentActivity: this.recentActivity,
      };
    }
  }

  // Generic Category Fetch from Database
  async getMasterItems(category: string, branch?: string) {
    category = category === 'academic-batches' ? 'batches' : category;
    try {
      const b = branch && branch !== 'branch-all' && branch !== 'All Branches' ? branch : null;
      const dbRecords = await this.prisma.masterRecord.findMany({
        where: {
          category,
          ...(b ? { OR: [{ branch: 'All Branches' }, { branch: b }] } : {}),
        },
        orderBy: { createdAt: 'asc' },
      });

      if (dbRecords.length > 0) {
        return dbRecords.map((r) => {
          const payload = typeof r.payload === 'object' && r.payload ? (r.payload as any) : {};
          const { id: _ignorePayloadId, ...cleanPayload } = payload;
          return { ...cleanPayload, id: r.id, name: r.name, code: r.code, branch: r.branch, status: r.status };
        });
      }
    } catch (e) {
      console.warn(`Prisma fetch fallback for ${category}:`, e);
    }

    // Fallback to in-memory state
    const b = branch && branch !== 'branch-all' && branch !== 'All Branches' ? branch : null;
    const filterByBranch = (list: any[]) => {
      if (!b) return list;
      return list.filter((item) => !item.branch || item.branch === 'All Branches' || item.branch === b);
    };

    switch (category) {
      case 'courses': return filterByBranch(this.courses);
      case 'program-types': return filterByBranch(this.programTypes);
      case 'specializations': return filterByBranch(this.specializations);
      case 'departments': return filterByBranch(this.departments);
      case 'academic-years': return filterByBranch(this.academicYears);
      case 'batches': return filterByBranch(this.batches);
      case 'fee-structures': return filterByBranch(this.feeStructures);
      case 'lead-sources': return filterByBranch(this.leadSources);
      case 'templates': return filterByBranch(this.templates);
      case 'holidays': return filterByBranch(this.holidays);
      default: return this.courses;
    }
  }

  // Create Item in Database
  async createMasterItem(category: string, itemData: any) {
    category = category === 'academic-batches' ? 'batches' : category;
    const name = itemData.name || itemData.academicYear || itemData.course || 'Master Record';
    const code = itemData.code || null;
    const branch = itemData.branch || 'All Branches';
    const status = itemData.status || 'Active';
    const { id: _ignoredCreateId, ...cleanItemData } = itemData;

    let dbRecord = null;
    try {
      dbRecord = await this.prisma.masterRecord.create({
        data: {
          category,
          name,
          code,
          branch,
          status,
          payload: cleanItemData,
        },
      });
    } catch (e) {
      console.warn('Prisma createMasterItem warning:', e);
    }

    const newItem = dbRecord
      ? { ...cleanItemData, id: dbRecord.id, name, code, branch, status }
      : { ...cleanItemData, id: `${category.slice(0, 3)}-${Date.now()}`, name, code, branch, status };

    // Keep in-memory cache updated
    switch (category) {
      case 'courses': this.courses.unshift(newItem); break;
      case 'program-types': this.programTypes.unshift(newItem); break;
      case 'specializations': this.specializations.unshift(newItem); break;
      case 'departments': this.departments.unshift(newItem); break;
      case 'academic-years': this.academicYears.unshift(newItem); break;
      case 'batches': this.batches.unshift(newItem); break;
      case 'fee-structures': this.feeStructures.unshift(newItem); break;
      case 'lead-sources': this.leadSources.unshift(newItem); break;
      case 'templates': this.templates.unshift(newItem); break;
      case 'holidays': this.holidays.unshift(newItem); break;
    }

    return newItem;
  }

  // Update Item in Database
  async updateMasterItem(category: string, id: string, itemData: any) {
    category = category === 'academic-batches' ? 'batches' : category;
    const name = itemData.name || itemData.academicYear || itemData.course || 'Master Record';
    const code = itemData.code || null;
    const branch = itemData.branch || 'All Branches';
    const status = itemData.status || 'Active';
    const { id: _ignoredUpdateId, ...cleanItemData } = itemData;

    try {
      let existing = await this.prisma.masterRecord.findUnique({ where: { id } }).catch(() => null);
      if (!existing && typeof this.prisma.masterRecord?.findFirst === 'function') {
        existing = await this.prisma.masterRecord.findFirst({ where: { category, code: id } }).catch(() => null);
      }
      if (existing) {
        const updated = await this.prisma.masterRecord.update({
          where: { id: existing.id },
          data: {
            name,
            code,
            branch,
            status,
            payload: cleanItemData,
          },
        });
        return { ...cleanItemData, id: updated.id, name, code, branch, status };
      }
    } catch (e) {
      console.warn('Prisma updateMasterItem warning:', e);
    }

    // In-memory fallback
    let targetList: any[] = [];
    switch (category) {
      case 'courses': targetList = this.courses; break;
      case 'program-types': targetList = this.programTypes; break;
      case 'specializations': targetList = this.specializations; break;
      case 'departments': targetList = this.departments; break;
      case 'academic-years': targetList = this.academicYears; break;
      case 'batches': targetList = this.batches; break;
      case 'fee-structures': targetList = this.feeStructures; break;
      case 'lead-sources': targetList = this.leadSources; break;
      case 'templates': targetList = this.templates; break;
      case 'holidays': targetList = this.holidays; break;
    }

    const idx = targetList.findIndex((it) => it.id === id);
    if (idx !== -1) {
      targetList[idx] = { ...targetList[idx], ...cleanItemData, name, code, branch, status };
      return targetList[idx];
    }
    return { id, ...cleanItemData, name, code, branch, status };
  }

  // Delete Item from Database
  async deleteMasterItem(category: string, id: string) {
    category = category === 'academic-batches' ? 'batches' : category;
    try {
      await this.prisma.masterRecord.delete({ where: { id } }).catch(async () => {
        if (typeof this.prisma.masterRecord?.deleteMany === 'function') {
          await this.prisma.masterRecord.deleteMany({
            where: {
              category,
              OR: [{ id }, { code: id }],
            },
          }).catch(() => null);
        }
      });
    } catch (e) {
      console.warn('Prisma deleteMasterItem warning:', e);
    }

    switch (category) {
      case 'courses': this.courses = this.courses.filter((i) => i.id !== id && i.code !== id); break;
      case 'program-types': this.programTypes = this.programTypes.filter((i) => i.id !== id && i.code !== id); break;
      case 'specializations': this.specializations = this.specializations.filter((i) => i.id !== id && i.code !== id); break;
      case 'departments': this.departments = this.departments.filter((i) => i.id !== id && i.code !== id); break;
      case 'academic-years': this.academicYears = this.academicYears.filter((i) => i.id !== id); break;
      case 'batches': this.batches = this.batches.filter((i) => i.id !== id && i.code !== id); break;
      case 'fee-structures': this.feeStructures = this.feeStructures.filter((i) => i.id !== id); break;
      case 'lead-sources': this.leadSources = this.leadSources.filter((i) => i.id !== id); break;
      case 'templates': this.templates = this.templates.filter((i) => i.id !== id); break;
      case 'holidays': this.holidays = this.holidays.filter((i) => i.id !== id); break;
    }
    return { success: true, id };
  }

  // Enhanced Courses Directory with real database relationships and derived status
  async getCoursesDirectory(branch?: string) {
    const courses = await this.getMasterItems('courses', branch);
    const [specializations, batches, feeStructures, academicYears] = await Promise.all([
      this.getMasterItems('specializations', branch),
      this.getMasterItems('batches', branch),
      this.getMasterItems('fee-structures', branch),
      this.getMasterItems('academic-years', branch),
    ]);

    const enriched = courses.map((c: any) => {
      const cName = (c.name || '').trim().toLowerCase();
      const cCode = (c.code || '').trim().toLowerCase();

      const matchedSpecs = specializations.filter((s: any) => {
        const sCourse = (s.course || '').trim().toLowerCase();
        return sCourse === cName || sCourse === cCode;
      });

      const matchedBatches = batches.filter((bt: any) => {
        const bCourse = (bt.course || '').trim().toLowerCase();
        return bCourse === cName || bCourse === cCode;
      });

      const matchedFee = feeStructures.find((f: any) => {
        const fCourse = (f.course || '').trim().toLowerCase();
        return fCourse === cName || fCourse === cCode;
      });

      const matchedYear = academicYears.find((ay: any) => {
        if (!ay.course || ay.course === 'All Courses') return false;
        const yCourse = ay.course.trim().toLowerCase();
        return yCourse === cName || yCourse === cCode;
      }) || academicYears.find((ay: any) => ay.isCurrent) || academicYears[0];

      const isDegree = ['mba', 'mca', 'b.com', 'bcom', 'm.com', 'mcom', 'bba', 'bca'].some(
        (deg) => cName.includes(deg) || cCode.includes(deg)
      );

      const hasBasicDetails = Boolean(c.name && c.code);
      const hasSpecializations = !isDegree || matchedSpecs.length > 0 || c.noSpecializationRequired;
      const hasFee = Boolean(matchedFee && Number(matchedFee.totalFee) > 0);
      const isDraft = c.status === 'Draft' || Boolean(c.isDraft);
      const isInactive = c.status === 'Inactive';

      let configStatus: 'Ready' | 'Setup Incomplete' | 'Draft' | 'Inactive' = 'Ready';
      if (isInactive) {
        configStatus = 'Inactive';
      } else if (isDraft) {
        configStatus = 'Draft';
      } else if (!hasFee) {
        configStatus = 'Setup Incomplete';
      } else {
        configStatus = 'Ready';
      }

      return {
        ...c,
        specializationsCount: matchedSpecs.length,
        feeStructure: matchedFee || null,
        feeStructureConfigured: Boolean(matchedFee),
        totalFee: matchedFee ? Number(matchedFee.totalFee || 0) : null,
        feeStructureName: matchedFee?.name || (matchedFee ? 'Standard Fee Structure' : 'Not configured'),
        feeStructureStatus: matchedFee ? `₹${Number(matchedFee.totalFee).toLocaleString('en-IN')}` : 'Not Configured',
        academicYear: c.academicYear || matchedYear?.academicYear || 'Not Set',
        configStatus,
        isDegree,
        checklist: {
          basicDetails: hasBasicDetails,
          programType: Boolean(c.programType),
          specializations: hasSpecializations,
          academicYear: Boolean(c.academicYear || matchedYear),
          feeStructure: hasFee,
        },
      };
    });

    const totalCourses = enriched.length;
    const activeCourses = enriched.filter((c: any) => c.status === 'Active' && c.configStatus !== 'Inactive').length;
    const setupIncomplete = enriched.filter((c: any) => c.configStatus === 'Setup Incomplete').length;
    const readyToPublish = enriched.filter((c: any) => c.configStatus === 'Ready').length;

    return {
      summary: {
        totalCourses,
        activeCourses,
        setupIncomplete,
        readyToPublish,
      },
      courses: enriched,
    };
  }

  // Course Details and Configuration Checklist
  async getCourseDetails(id: string, branch?: string) {
    if (!id || id === 'undefined' || id.trim() === '') {
      throw new BadRequestException('A valid Course ID or Code is required.');
    }
    const courses = await this.getMasterItems('courses');
    const course = courses.find((c: any) => c.id === id || c.code?.toLowerCase() === id.toLowerCase() || c.name?.toLowerCase() === id.toLowerCase());
    if (!course) {
      throw new NotFoundException(`Course not found for identifier: ${id}`);
    }

    const cName = (course.name || '').trim().toLowerCase();
    const cCode = (course.code || '').trim().toLowerCase();

    const [specializations, batches, feeStructures, academicYears, departments, allActivity] = await Promise.all([
      this.getMasterItems('specializations'),
      this.getMasterItems('batches'),
      this.getMasterItems('fee-structures'),
      this.getMasterItems('academic-years'),
      this.getMasterItems('departments'),
      this.prisma.masterRecord.findMany({
        where: {
          OR: [
            { id: course.id },
            { name: course.name },
            { code: course.code },
          ],
        },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      }).catch(() => []),
    ]);

    const courseSpecs = specializations.filter((s: any) => {
      const sc = (s.course || '').trim().toLowerCase();
      return sc === cName || sc === cCode;
    });

    const courseBatches = batches.filter((b: any) => {
      const bc = (b.course || '').trim().toLowerCase();
      return bc === cName || bc === cCode;
    });

    const courseFeeStructures = feeStructures.filter((f: any) => {
      const fc = (f.course || '').trim().toLowerCase();
      return fc === cName || fc === cCode;
    });

    const isDegree = ['mba', 'mca', 'b.com', 'bcom', 'm.com', 'mcom', 'bba', 'bca'].some(
      (deg) => cName.includes(deg) || cCode.includes(deg)
    );

    const hasBasicDetails = Boolean(course.name && course.code);
    const hasSpecializations = !isDegree || courseSpecs.length > 0;
    const hasFee = courseFeeStructures.length > 0 && Number(courseFeeStructures[0].totalFee) > 0;
    const isDraft = course.status === 'Draft' || Boolean(course.isDraft);
    const isInactive = course.status === 'Inactive';

    let configStatus: 'Ready' | 'Setup Incomplete' | 'Draft' | 'Inactive' = 'Ready';
    if (isInactive) configStatus = 'Inactive';
    else if (isDraft) configStatus = 'Draft';
    else if (!hasFee) configStatus = 'Setup Incomplete';
    else configStatus = 'Ready';

    const checklist = [
      { id: 'basic', label: 'Basic Course Details', complete: hasBasicDetails, required: true, description: `${course.name} (${course.code})` },
      { id: 'programType', label: 'Program Type Track', complete: Boolean(course.programType), required: true, description: course.programType || 'General Program' },
      { id: 'specializations', label: 'Specializations Track', complete: hasSpecializations, required: isDegree, count: courseSpecs.length, description: isDegree ? `${courseSpecs.length} Track(s) Configured` : 'Not Required (Vocational/Cert)' },
      { id: 'academicYear', label: 'Academic Year Association', complete: Boolean(course.academicYear || academicYears.length > 0), required: false, description: course.academicYear || (academicYears[0]?.academicYear ?? 'General Session') },
      { id: 'feeStructure', label: 'Fee Structure Configuration', complete: hasFee, required: true, description: hasFee ? `Total Fee: ₹${Number(courseFeeStructures[0].totalFee).toLocaleString('en-IN')}` : 'Fee Structure Missing' },
    ];

    const activityHistory = allActivity.map((act: any) => ({
      id: act.id,
      title: `${act.category.toUpperCase()}: ${act.name || 'Record'}`,
      description: `Status: ${act.status} • Branch: ${act.branch || 'All Branches'}`,
      updatedBy: 'Admin',
      updatedAt: act.updatedAt ? new Date(act.updatedAt).toLocaleString() : 'Recently',
    }));

    return {
      course: {
        ...course,
        configStatus,
        isDegree,
        specializationsCount: courseSpecs.length,
      },
      specializations: courseSpecs,
      feeStructures: courseFeeStructures,
      academicYears,
      departments,
      checklist,
      configStatus,
      activityHistory,
    };
  }

  // Save Guided Course Setup Wizard
  async saveCourseWizardSetup(data: any) {
    const { course, specializations, academicYear, batches, feeStructure, isDraft } = data;
    if (!course?.name || !course?.code) {
      throw new BadRequestException('Course Name and Course Code are required.');
    }

    const branch = course.branch || data.branch || 'All Branches';
    const status = isDraft ? 'Draft' : course.status || 'Active';

    // 1. Check Course uniqueness (unless editing the same course)
    const existingCourses = await this.getMasterItems('courses');
    const courseRecord = course.id ? existingCourses.find((c: any) => c.id === course.id) : null;
    const prevCourseName = courseRecord?.name || course.name;
    const prevCourseCode = courseRecord?.code || course.code;

    const duplicate = existingCourses.find(
      (c: any) => c.code?.toLowerCase() === course.code.trim().toLowerCase() && c.id !== course.id
    );
    if (duplicate) {
      throw new BadRequestException(`A course with code "${course.code}" already exists in ${branch}.`);
    }

    // 2. Save or update Course
    const { id: _cId, ...courseWithoutId } = course;
    const coursePayload = {
      ...courseWithoutId,
      status,
      isDraft: Boolean(isDraft),
      academicYear: academicYear?.academicYear || course.academicYear || '',
    };

    let savedCourse: any;
    if (course.id && course.id.trim() !== '') {
      savedCourse = await this.updateMasterItem('courses', course.id, coursePayload);
    } else {
      savedCourse = await this.createMasterItem('courses', coursePayload);
    }

    const courseName = savedCourse.name;
    const courseCode = savedCourse.code;

    // 3. Save Specializations (if provided)
    const savedSpecializations: any[] = [];
    if (Array.isArray(specializations) && specializations.length > 0) {
      const existingSpecs = await this.getMasterItems('specializations', branch);
      for (const spec of specializations) {
        if (!spec.name) continue;
        const specPayload = {
          name: spec.name.trim(),
          code: spec.code || `${courseCode}-${spec.name.slice(0, 3).toUpperCase()}`,
          course: courseName,
          status: spec.status || 'Active',
          branch,
        };

        const existing = existingSpecs.find(
          (s: any) =>
            (s.course?.toLowerCase() === courseName.toLowerCase() ||
             s.course?.toLowerCase() === courseCode.toLowerCase() ||
             s.course?.toLowerCase() === prevCourseName.toLowerCase() ||
             s.course?.toLowerCase() === prevCourseCode.toLowerCase() ||
             (spec.id && s.id === spec.id)) &&
            s.name.toLowerCase() === spec.name.trim().toLowerCase()
        );

        if (existing) {
          const updated = await this.updateMasterItem('specializations', existing.id, { ...existing, ...specPayload });
          savedSpecializations.push(updated);
        } else {
          const created = await this.createMasterItem('specializations', specPayload);
          savedSpecializations.push(created);
        }
      }
    }

    // 4. Save Academic Year (if provided and new)
    let savedAcademicYear = null;
    if (academicYear?.academicYear) {
      const existingYears = await this.getMasterItems('academic-years', branch);
      const existingYear = existingYears.find((y: any) => y.academicYear === academicYear.academicYear);
      if (!existingYear) {
        savedAcademicYear = await this.createMasterItem('academic-years', {
          academicYear: academicYear.academicYear,
          course: courseName,
          startDate: academicYear.startDate || '2026-06-01',
          endDate: academicYear.endDate || '2027-05-31',
          isCurrent: Boolean(academicYear.isCurrent),
          status: 'ACTIVE',
          branch,
        });
      } else {
        savedAcademicYear = existingYear;
      }
    }

    // 5. Save Batches (if provided)
    const savedBatches: any[] = [];
    if (Array.isArray(batches) && batches.length > 0) {
      const existingBatches = await this.getMasterItems('batches', branch);
      for (const batch of batches) {
        if (!batch.name) continue;
        const bCode = batch.code || `${courseCode}-${Date.now().toString().slice(-4)}`;
        const batchPayload = {
          name: batch.name,
          code: bCode,
          course: courseName,
          specialization: batch.specialization || 'Core Track',
          academicYear: batch.academicYear || academicYear?.academicYear || '',
          startDate: batch.startDate || '',
          endDate: batch.endDate || '',
          capacity: Number(batch.capacity) || 60,
          status: batch.status || 'Active',
          branch,
        };

        const existing = existingBatches.find(
          (b: any) =>
            b.course?.toLowerCase() === courseName.toLowerCase() &&
            (b.code?.toLowerCase() === bCode.toLowerCase() || b.name?.toLowerCase() === batch.name.toLowerCase())
        );

        if (existing) {
          const updated = await this.updateMasterItem('batches', existing.id, { ...existing, ...batchPayload });
          savedBatches.push(updated);
        } else {
          const created = await this.createMasterItem('batches', batchPayload);
          savedBatches.push(created);
        }
      }
    }

    // 6. Save Fee Structure (if provided)
    let savedFeeStructure = null;
    if (feeStructure && (Number(feeStructure.totalFee) > 0 || Array.isArray(feeStructure.feeItems))) {
      const existingFees = await this.getMasterItems('fee-structures', branch);
      const feeYear = feeStructure.academicYear || academicYear?.academicYear || '';
      const feePayload = {
        course: courseName,
        academicYear: feeYear,
        totalFee: Number(feeStructure.totalFee) || 0,
        feeItems: feeStructure.feeItems || [],
        installments: feeStructure.installments || [],
        status: feeStructure.status || 'Active',
        branch,
      };

      const existing = existingFees.find(
        (f: any) => f.course?.toLowerCase() === courseName.toLowerCase() && f.academicYear === feeYear
      );

      if (existing) {
        savedFeeStructure = await this.updateMasterItem('fee-structures', existing.id, { ...existing, ...feePayload });
      } else {
        savedFeeStructure = await this.createMasterItem('fee-structures', feePayload);
      }
    }

    return {
      success: true,
      course: savedCourse,
      specializations: savedSpecializations,
      academicYear: savedAcademicYear,
      batches: savedBatches,
      feeStructure: savedFeeStructure,
      isDraft: Boolean(isDraft),
    };
  }

  // Academic Masters consolidated fetch method
  async getAcademicMasters() {
    const courses = await this.getMasterItems('courses');
    return {
      all: courses,
      courses,
      programTypes: await this.getMasterItems('program-types'),
      specializations: await this.getMasterItems('specializations'),
      academicYears: await this.getMasterItems('academic-years'),
      batches: await this.getMasterItems('batches'),
      feeStructures: await this.getMasterItems('fee-structures'),
      leadSources: await this.getMasterItems('lead-sources'),
      templates: await this.getMasterItems('templates'),
      holidays: await this.getMasterItems('holidays'),
    };
  }

  async addAcademicMaster(data: any) {
    return this.createMasterItem('courses', data);
  }

  async updateAcademicMaster(id: string, data: any) {
    return this.updateMasterItem('courses', id, data);
  }

  async deleteAcademicMaster(id: string) {
    return this.deleteMasterItem('courses', id);
  }
}
