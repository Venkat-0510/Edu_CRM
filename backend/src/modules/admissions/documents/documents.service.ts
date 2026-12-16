import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { AdmissionsService } from '../admissions/admissions.service';
import { StudentsService } from '../students/students.service';
import { StudentDocumentItem, DocumentFilterDto, UploadDocumentDto, DocumentStatsDto } from './documents.types';

@Injectable()
export class DocumentsService {
  private directDocuments: StudentDocumentItem[] = [];

  constructor(
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService: AdmissionsService,
    @Inject(forwardRef(() => StudentsService))
    private readonly studentsService: StudentsService,
  ) {}

  private parseCompositeId(id: string): { admissionId?: string; docId?: string } {
    if (id.includes('__')) {
      const [admissionId, docId] = id.split('__');
      return { admissionId, docId };
    }
    return {};
  }

  async getAllDocuments(filters: DocumentFilterDto = {}): Promise<{
    items: StudentDocumentItem[];
    total: number;
    stats: DocumentStatsDto;
  }> {
    const admissions = await this.admissionsService.getAdmissions();
    const docList: StudentDocumentItem[] = [];

    // 1. Flatten all admission documents
    for (const adm of admissions) {
      const checklist = adm.documentsChecklist || [];
      for (const d of checklist) {
        const isUploaded = d.uploadStatus === 'Uploaded' || Boolean(d.fileUrl) || d.status === 'Uploaded' || d.status === 'Verified';
        const uploadStatus: 'Uploaded' | 'Pending' = isUploaded ? 'Uploaded' : 'Pending';

        let verificationStatus: 'Pending' | 'Verified' | 'Rejected' = 'Pending';
        if (d.verificationStatus === 'Verified' || d.status === 'Verified') {
          verificationStatus = 'Verified';
        } else if (d.verificationStatus === 'Rejected' || d.status === 'Rejected') {
          verificationStatus = 'Rejected';
        } else {
          verificationStatus = 'Pending';
        }

        // Determine file type
        let fileType = 'pdf';
        const fname = (d.fileName || d.fileUrl || '').toLowerCase();
        if (fname.endsWith('.jpg') || fname.endsWith('.jpeg') || fname.endsWith('.png') || fname.endsWith('.webp')) {
          fileType = 'image';
        } else if (fname.endsWith('.doc') || fname.endsWith('.docx')) {
          fileType = 'doc';
        }

        docList.push({
          id: `${adm.id}__${d.id}`,
          admissionId: adm.id,
          admissionNo: adm.admissionNo,
          studentId: adm.studentId,
          studentName: adm.studentName,
          fatherName: adm.fatherName,
          mobile: adm.mobile,
          email: adm.email,
          course: adm.course,
          batch: adm.batch,
          branch: adm.branch,
          documentType: d.type || 'Certificate',
          documentName: d.name,
          fileName: d.fileName || (d.fileUrl ? `${d.name.toLowerCase().replace(/\s+/g, '_')}.pdf` : undefined),
          fileUrl: d.fileUrl,
          fileSize: d.fileSize || (isUploaded ? '1.4 MB' : undefined),
          fileType,
          required: Boolean(d.required),
          uploadStatus,
          verificationStatus,
          uploadedAt: d.uploadedAt,
          verifiedBy: d.verifiedBy,
          verifiedAt: d.verifiedAt,
          rejectionReason: d.rejectionReason,
          notes: d.notes,
          source: 'ADMISSION',
        });
      }
    }

    // 2. Include any standalone / student-direct documents
    for (const direct of this.directDocuments) {
      if (!docList.some((existing) => existing.id === direct.id)) {
        docList.push(direct);
      }
    }

    // 3. Compute overall stats before filtering
    const stats = this.computeStats(docList, filters.branch);

    // 4. Apply filters
    let filtered = [...docList];

    if (filters.branch && filters.branch !== 'All' && filters.branch !== 'All Branches') {
      const bFilter = filters.branch.toLowerCase().trim();
      filtered = filtered.filter((d) => (d.branch || '').toLowerCase().includes(bFilter) || bFilter.includes((d.branch || '').toLowerCase()));
    }

    if (filters.status && filters.status !== 'All' && filters.status !== 'ALL') {
      const sFilter = filters.status.toLowerCase().trim();
      filtered = filtered.filter((d) => d.verificationStatus.toLowerCase() === sFilter);
    }

    if (filters.uploadStatus && filters.uploadStatus !== 'All' && filters.uploadStatus !== 'ALL') {
      const uFilter = filters.uploadStatus.toLowerCase().trim();
      filtered = filtered.filter((d) => d.uploadStatus.toLowerCase() === uFilter);
    }

    if (filters.documentType && filters.documentType !== 'All' && filters.documentType !== 'ALL') {
      const tFilter = filters.documentType.toLowerCase().trim();
      filtered = filtered.filter((d) => (d.documentType || '').toLowerCase().includes(tFilter) || (d.documentName || '').toLowerCase().includes(tFilter));
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      filtered = filtered.filter((d) => {
        return (
          (d.studentName || '').toLowerCase().includes(q) ||
          (d.mobile || '').replace(/\D/g, '').includes(q.replace(/\D/g, '')) ||
          (d.admissionNo || '').toLowerCase().includes(q) ||
          (d.studentId || '').toLowerCase().includes(q) ||
          (d.documentName || '').toLowerCase().includes(q) ||
          (d.fileName || '').toLowerCase().includes(q) ||
          (d.course || '').toLowerCase().includes(q)
        );
      });
    }

    // Sort: Pending verification first, then Uploaded, then verified, then missing
    filtered.sort((a, b) => {
      const order = { 'Pending': 0, 'Rejected': 1, 'Verified': 2 };
      const statusDiff = (order[a.verificationStatus] ?? 3) - (order[b.verificationStatus] ?? 3);
      if (statusDiff !== 0) return statusDiff;
      return (b.uploadedAt || '').localeCompare(a.uploadedAt || '');
    });

    return {
      items: filtered,
      total: filtered.length,
      stats,
    };
  }

  async getStats(branch?: string): Promise<DocumentStatsDto> {
    const { stats } = await this.getAllDocuments({ branch });
    return stats;
  }

  private computeStats(allDocs: StudentDocumentItem[], branch?: string): DocumentStatsDto {
    let docs = allDocs;
    if (branch && branch !== 'All' && branch !== 'All Branches') {
      const bFilter = branch.toLowerCase().trim();
      docs = docs.filter((d) => (d.branch || '').toLowerCase().includes(bFilter) || bFilter.includes((d.branch || '').toLowerCase()));
    }

    const total = docs.length;
    const uploaded = docs.filter((d) => d.uploadStatus === 'Uploaded').length;
    const pendingUpload = docs.filter((d) => d.uploadStatus === 'Pending').length;
    const verified = docs.filter((d) => d.verificationStatus === 'Verified').length;
    const rejected = docs.filter((d) => d.verificationStatus === 'Rejected').length;
    const pendingVerification = docs.filter((d) => d.uploadStatus === 'Uploaded' && d.verificationStatus === 'Pending').length;
    const verificationRate = uploaded > 0 ? Math.round((verified / uploaded) * 100) : 0;

    return {
      total,
      uploaded,
      pendingUpload,
      pendingVerification,
      verified,
      rejected,
      verificationRate,
    };
  }

  async getDocumentScopeMeta(id: string): Promise<{ organizationId?: string; branch?: string }> {
    const { admissionId } = this.parseCompositeId(id);
    if (admissionId) {
      const adm = await this.admissionsService.getAdmissionById(admissionId);
      return { organizationId: (adm as any).organizationId, branch: adm.branch };
    }
    const direct = this.directDocuments.find((d) => d.id === id);
    if (!direct) {
      throw new NotFoundException(`Document ${id} not found`);
    }
    return { organizationId: (direct as any).organizationId, branch: direct.branch };
  }

  async verifyDocument(id: string, actingUser?: string, notes?: string): Promise<StudentDocumentItem> {
    const { admissionId, docId } = this.parseCompositeId(id);
    const user = actingUser || 'Branch Admin';

    if (admissionId && docId) {
      await this.admissionsService.verifyDocument(admissionId, docId, user);
      const res = await this.getAllDocuments();
      const updated = res.items.find((d) => d.id === id);
      if (!updated) {
        throw new NotFoundException(`Document ${id} not found after verification`);
      }
      return updated;
    }

    // Direct document verification
    const directIdx = this.directDocuments.findIndex((d) => d.id === id);
    if (directIdx !== -1) {
      this.directDocuments[directIdx].verificationStatus = 'Verified';
      this.directDocuments[directIdx].verifiedBy = user;
      this.directDocuments[directIdx].verifiedAt = new Date().toISOString();
      this.directDocuments[directIdx].rejectionReason = undefined;
      return this.directDocuments[directIdx];
    }

    throw new NotFoundException(`Document ${id} not found`);
  }

  async rejectDocument(id: string, rejectionReason: string, actingUser?: string): Promise<StudentDocumentItem> {
    const { admissionId, docId } = this.parseCompositeId(id);
    const user = actingUser || 'Branch Admin';

    if (admissionId && docId) {
      await this.admissionsService.rejectDocument(admissionId, docId, rejectionReason, user);
      const res = await this.getAllDocuments();
      const updated = res.items.find((d) => d.id === id);
      if (!updated) {
        throw new NotFoundException(`Document ${id} not found after rejection`);
      }
      return updated;
    }

    // Direct document rejection
    const directIdx = this.directDocuments.findIndex((d) => d.id === id);
    if (directIdx !== -1) {
      this.directDocuments[directIdx].verificationStatus = 'Rejected';
      this.directDocuments[directIdx].rejectionReason = rejectionReason || 'Document invalid or illegible';
      this.directDocuments[directIdx].verifiedBy = user;
      this.directDocuments[directIdx].verifiedAt = new Date().toISOString();
      return this.directDocuments[directIdx];
    }

    throw new NotFoundException(`Document ${id} not found`);
  }

  async resetDocument(id: string, actingUser?: string): Promise<StudentDocumentItem> {
    const { admissionId, docId } = this.parseCompositeId(id);
    const user = actingUser || 'Branch Admin';

    if (admissionId && docId) {
      const adm = await this.admissionsService.getAdmissionById(admissionId);
      const checklist = adm.documentsChecklist || [];
      const item = checklist.find((d) => d.id === docId);
      if (item) {
        item.verificationStatus = 'Pending';
        item.status = item.fileUrl ? 'Uploaded' : 'Pending';
        item.verifiedBy = undefined;
        item.verifiedAt = undefined;
        item.rejectionReason = undefined;
        await this.admissionsService.updateAdmission(admissionId, { documentsChecklist: checklist });
      }
      const res = await this.getAllDocuments();
      return res.items.find((d) => d.id === id) || ({} as any);
    }

    const directIdx = this.directDocuments.findIndex((d) => d.id === id);
    if (directIdx !== -1) {
      this.directDocuments[directIdx].verificationStatus = 'Pending';
      this.directDocuments[directIdx].verifiedBy = undefined;
      this.directDocuments[directIdx].verifiedAt = undefined;
      this.directDocuments[directIdx].rejectionReason = undefined;
      return this.directDocuments[directIdx];
    }

    throw new NotFoundException(`Document ${id} not found`);
  }

  async uploadDocument(dto: UploadDocumentDto, actingUser?: string): Promise<StudentDocumentItem> {
    const user = actingUser || 'Branch Admin';
    let targetAdmissionId = dto.admissionId;

    // If studentId was given without admissionId, find corresponding admission
    if (!targetAdmissionId && dto.studentId) {
      const admissions = await this.admissionsService.getAdmissions();
      const match = admissions.find((a) => a.studentId === dto.studentId);
      if (match) targetAdmissionId = match.id;
    }

    if (targetAdmissionId) {
      const updatedAdm = await this.admissionsService.uploadOrUpdateDocument(targetAdmissionId, {
        documentType: dto.documentType,
        documentName: dto.documentName,
        fileName: dto.fileName,
        fileUrl: dto.fileUrl,
        fileSize: dto.fileSize || '1.5 MB',
        required: dto.required,
        notes: dto.notes,
        actingUser: user,
      });

      const res = await this.getAllDocuments();
      const match = res.items.find(
        (d) => d.admissionId === targetAdmissionId && d.documentName.toLowerCase() === dto.documentName.toLowerCase(),
      );
      if (match) return match;
    }

    // Otherwise create direct document
    const newDoc: StudentDocumentItem = {
      id: `doc-direct-${Date.now()}`,
      admissionId: targetAdmissionId || 'DIRECT',
      admissionNo: 'DIRECT-DOC',
      studentId: dto.studentId || 'STD-EXT',
      studentName: 'External Candidate',
      mobile: '9876543210',
      course: 'General',
      branch: 'Bangalore Branch',
      documentType: dto.documentType,
      documentName: dto.documentName,
      fileName: dto.fileName,
      fileUrl: dto.fileUrl,
      fileSize: dto.fileSize || '1.5 MB',
      fileType: dto.fileName.endsWith('.pdf') ? 'pdf' : 'image',
      required: Boolean(dto.required),
      uploadStatus: 'Uploaded',
      verificationStatus: 'Pending',
      uploadedAt: new Date().toISOString(),
      notes: dto.notes,
      source: 'DIRECT',
    };

    this.directDocuments.unshift(newDoc);
    return newDoc;
  }

  async deleteDocument(id: string, actingUser?: string): Promise<{ success: boolean; message: string }> {
    const { admissionId, docId } = this.parseCompositeId(id);
    const user = actingUser || 'Branch Admin';

    if (admissionId && docId) {
      await this.admissionsService.deleteOrResetDocument(admissionId, docId, user);
      return { success: true, message: 'Document removed from admission checklist' };
    }

    const directIdx = this.directDocuments.findIndex((d) => d.id === id);
    if (directIdx !== -1) {
      this.directDocuments.splice(directIdx, 1);
      return { success: true, message: 'Direct document deleted successfully' };
    }

    throw new NotFoundException(`Document ${id} not found`);
  }
}

