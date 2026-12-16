import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AdmissionsService } from '../../admissions/admissions/admissions.service';
import { StudentsService } from '../../admissions/students/students.service';
import { FinanceService } from '../../finance/fees/finance.service';
import { LeadsController } from '../../crm/leads/leads.controller';
import { BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { isUuid } from '../../crm/shared/crm-workflow.helper';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService: AdmissionsService,
    @Inject(forwardRef(() => StudentsService))
    private readonly studentsService: StudentsService,
    @Inject(forwardRef(() => FinanceService))
    private readonly financeService: FinanceService,
  ) { }

  async getDashboardStats(scope: BranchScopeContext) {
    const orgId = scope.organizationId;
    let branchName: string | null = null;
    if (scope.effectiveBranchId) {
      const effectiveIsUuid = isUuid(scope.effectiveBranchId);
      const dbBranch = await this.prisma.branch.findFirst({
        where: {
          ...(orgId ? { organizationId: orgId } : {}),
          OR: [
            ...(effectiveIsUuid ? [{ id: scope.effectiveBranchId }] : []),
            { branchCode: scope.effectiveBranchId },
            { branchName: scope.effectiveBranchId },
          ],
        },
      });
      if (dbBranch) {
        branchName = dbBranch.branchName;
      } else {
        branchName = scope.effectiveBranchId;
      }
    }

    const whereOrg = orgId ? { organizationId: orgId, deletedAt: null } : { deletedAt: null };
    const effectiveIsUuidForCount = isUuid(scope.effectiveBranchId);

    const [totalBranches, totalUsers, dbLeadsCount] = await Promise.all([
      scope.effectiveBranchId
        ? 1
        : this.prisma.branch.count({ where: { ...whereOrg, status: 'ACTIVE' } }),
      scope.effectiveBranchId
        ? this.prisma.user.count({
          where: {
            ...whereOrg,
            status: 'ACTIVE',
            NOT: [
              { email: { contains: 'crafzio', mode: 'insensitive' } },
              { designation: { contains: 'crafzio', mode: 'insensitive' } },
            ],
            OR: [
              ...(effectiveIsUuidForCount ? [{ branchId: scope.effectiveBranchId as string }] : []),
              ...(branchName ? [{ branch: { branchName } }] : []),
            ],
          },
        })
        : this.prisma.user.count({
          where: {
            ...whereOrg,
            status: 'ACTIVE',
            NOT: [
              { email: { contains: 'crafzio', mode: 'insensitive' } },
              { designation: { contains: 'crafzio', mode: 'insensitive' } },
            ],
          },
        }),
      this.prisma.lead.count({ where: whereOrg }),
    ]);

    const leads = orgId
      ? await this.prisma.lead.findMany({ where: whereOrg })
      : (LeadsController.importedLeadsStore || []);

    const filteredLeads = branchName
      ? leads.filter((l: any) => {
        const b = (l.branch?.branchName || l.branch || '').toLowerCase().trim();
        const target = branchName!.toLowerCase().trim();
        return b.includes(target) || target.includes(b);
      })
      : leads;

    const admissions = await this.admissionsService.getAdmissions();
    const filteredAdmissions = (orgId || branchName)
      ? admissions.filter((a: any) => {
        const matchesOrg = !orgId || a.organizationId === orgId;
        const matchesBranch = !branchName || (a.branch && a.branch.toLowerCase().trim() === branchName.toLowerCase().trim());
        return matchesOrg && matchesBranch;
      })
      : admissions;

    const students = await this.studentsService.getStudents();
    const filteredStudents = (orgId || branchName)
      ? students.filter((s: any) => {
        const matchesOrg = !orgId || s.organizationId === orgId;
        const matchesBranch = !branchName || (s.branch && s.branch.toLowerCase().trim() === branchName.toLowerCase().trim());
        return matchesOrg && matchesBranch;
      })
      : students;

    const payments = await this.financeService.getPayments();
    const filteredPayments = (orgId || branchName)
      ? payments.filter((p: any) => {
        const matchesOrg = !orgId || p.organizationId === orgId;
        const matchesBranch = !branchName || (p.branch && p.branch.toLowerCase().trim() === branchName.toLowerCase().trim());
        return matchesOrg && matchesBranch;
      })
      : payments;

    const totalRevenueNum = filteredPayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
    let totalRevenue = '₹0';
    if (totalRevenueNum >= 10000000) {
      totalRevenue = `₹${(totalRevenueNum / 10000000).toFixed(2)} Cr`;
    } else if (totalRevenueNum >= 100000) {
      totalRevenue = `₹${(totalRevenueNum / 100000).toFixed(2)} Lakhs`;
    } else if (totalRevenueNum > 0) {
      totalRevenue = `₹${totalRevenueNum.toLocaleString('en-IN')}`;
    }

    const pendingFeesNum = filteredPayments.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
    let pendingFees = '₹0';
    if (pendingFeesNum >= 10000000) {
      pendingFees = `₹${(pendingFeesNum / 10000000).toFixed(2)} Cr`;
    } else if (pendingFeesNum >= 100000) {
      pendingFees = `₹${(pendingFeesNum / 100000).toFixed(2)} Lakhs`;
    } else if (pendingFeesNum > 0) {
      pendingFees = `₹${pendingFeesNum.toLocaleString('en-IN')}`;
    }

    const totalLeadsCount = filteredLeads.length;
    const totalAdmissionsCount = filteredAdmissions.length;
    const conversionRateVal = totalLeadsCount > 0
      ? ((totalAdmissionsCount / totalLeadsCount) * 100).toFixed(2)
      : '0.00';
    const conversionRate = `${conversionRateVal}%`;

    const leadsGrowth = totalLeadsCount > 0 ? `${totalLeadsCount} Total` : '0 This Month';
    const admissionsGrowth = totalAdmissionsCount > 0 ? `${totalAdmissionsCount} Total` : '0 This Month';
    const revenueGrowth = totalRevenueNum > 0 ? 'Active' : '₹0';

    // Generate real date intervals for the current month
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const monthShort = now.toLocaleString('en-US', { month: 'short' });

    const sampleDays = [1, Math.min(5, daysInMonth), Math.min(10, daysInMonth), Math.min(15, daysInMonth), Math.min(20, daysInMonth), Math.min(25, daysInMonth), daysInMonth];
    const uniqueSampleDays = Array.from(new Set(sampleDays)).sort((a, b) => a - b);

    const leadsTrend: any[] = [];
    uniqueSampleDays.forEach((day) => {
      const dayDate = new Date(currentYear, currentMonth, day, 23, 59, 59, 999);
      const dayLabel = `${String(day).padStart(2, '0')} ${monthShort}`;

      const leadsUpToDate = filteredLeads.filter((l: any) => {
        if (!l.createdAt) return true;
        const created = new Date(l.createdAt);
        return created <= dayDate;
      });

      const newLeads = leadsUpToDate.filter((l: any) => ['New', 'Fresh Lead', 'Open'].includes(l.status)).length;
      const contactedLeads = leadsUpToDate.filter((l: any) => ['Contacted', 'In Progress', 'Follow-up'].includes(l.status)).length;
      const interestedLeads = leadsUpToDate.filter((l: any) => ['Interested', 'Counseling Scheduled', 'Admission Ready'].includes(l.status)).length;
      const convertedLeads = leadsUpToDate.filter((l: any) => ['Converted', 'Admitted'].includes(l.status)).length;

      leadsTrend.push({
        date: dayLabel,
        total: leadsUpToDate.length,
        leads: leadsUpToDate.length,
        new: newLeads,
        contacted: contactedLeads,
        interested: interestedLeads,
        converted: convertedLeads,
      });
    });

    const contactedCount = filteredLeads.filter((l: any) => ['Contacted', 'In Progress', 'Follow-up'].includes(l.status)).length;
    const interestedCount = filteredLeads.filter((l: any) => ['Interested', 'Hot / Interested', 'Admission Ready'].includes(l.status)).length;
    const admissionFunnel = {
      totalLeads: totalLeadsCount,
      contacted: contactedCount,
      interested: interestedCount,
      admissions: totalAdmissionsCount,
      conversionRate,
    };

    const branchRevenues: Record<string, number> = {};
    filteredPayments.forEach((p: any) => {
      const b = p.branch || 'Main Branch';
      branchRevenues[b] = (branchRevenues[b] || 0) + (p.paidAmount || 0);
    });
    const topBranches = Object.entries(branchRevenues)
      .map(([branch, rev], idx) => ({
        rank: idx + 1,
        course: 'Popular Program',
        branch,
        revenue: rev,
        growth: 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const sourceCounts: Record<string, number> = {};
    filteredLeads.forEach((l: any) => {
      const src = l.leadSource || 'Others';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;
    });
    const leadSourceDistribution = Object.entries(sourceCounts).map(([name, count]) => {
      const percentage = totalLeadsCount > 0
        ? `${Math.round((count / totalLeadsCount) * 100)}%`
        : '0%';
      return { name, count, percentage };
    });

    const recentActivities: any[] = [];
    filteredAdmissions.slice(0, 3).forEach((a: any, idx: number) => {
      const actTime = a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-GB') : 'Recently';
      recentActivities.push({
        id: `act-adm-${a.id || idx}`,
        text: `Admission created for ${a.studentName || 'Student'}`,
        detail: `Course: ${a.course || 'Program'} (${a.branch || 'Branch'})`,
        time: actTime,
        type: 'admission',
      });
    });
    filteredLeads.slice(0, 3).forEach((l: any, idx: number) => {
      const actTime = l.createdAt ? new Date(l.createdAt).toLocaleDateString('en-GB') : 'Recently';
      recentActivities.push({
        id: `act-lead-${l.id || idx}`,
        text: `New lead: ${l.firstName || l.studentName || 'Anonymous'}`,
        detail: `Source: ${l.leadSource || 'Direct'} (${l.branch?.branchName || l.branch || 'Branch'})`,
        time: actTime,
        type: 'lead',
      });
    });

    const taskSummary = {
      pendingFollowups: filteredLeads.filter((l: any) => l.status === 'Follow-up').length,
      counselingScheduled: filteredLeads.filter((l: any) => l.status === 'Counseling Scheduled').length,
      meetingsToday: 0,
      documentsPending: filteredAdmissions.filter((a: any) => a.documentStatus === 'Pending').length,
      feeInstallmentsDue: filteredAdmissions.filter((a: any) => a.feeStatus === 'Pending' || a.feeStatus === 'Partial').length,
    };

    return {
      success: true,
      data: {
        totalBranches,
        totalUsers,
        totalLeads: totalLeadsCount,
        totalAdmissions: totalAdmissionsCount,
        totalRevenue,
        pendingFees,
        revenueGrowth,
        leadsGrowth,
        admissionsGrowth,
        leadsTrend,
        admissionFunnel,
        topBranches,
        leadSourceDistribution,
        recentActivities,
        taskSummary,
      },
    };
  }
}
