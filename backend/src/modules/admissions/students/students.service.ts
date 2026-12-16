import { Injectable, NotFoundException, Inject, forwardRef, OnModuleInit, Optional } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { AdmissionsService } from '../../admissions/admissions/admissions.service';
import { NotificationGateway } from '../../../websocket/notification.gateway';

export interface StudentDocument {
  id: string;
  name: string;
  type: string;
  status: 'Pending' | 'Uploaded' | 'Verified' | 'Rejected';
  uploadedAt?: string;
  verifiedBy?: string;
  fileUrl?: string;
}

export interface StudentActivityLog {
  id: string;
  user: string;
  action: string;
  date: string;
  time: string;
  ipAddress?: string;
}

export interface StudentRecord {
  id: string;
  studentId: string;
  admissionNo: string;
  rollNo: string;
  name: string;
  fatherName: string;
  motherName?: string;
  photoUrl?: string;
  mobile: string;
  whatsapp?: string;
  email: string;
  gender: string;
  dob: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  emergencyContact?: string;
  course: string;
  specialization?: string;
  batch: string;
  academicYear: string;
  section?: string;
  medium?: string;
  joiningDate: string;
  branch: string;
  attendancePct: number;
  status: 'Active' | 'Inactive' | 'Graduated' | 'Suspended' | 'Dropped Out';
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  feeStatus: 'Paid' | 'Partial' | 'Pending';
  installments?: any[];
  documents?: StudentDocument[];
  activityLogs?: StudentActivityLog[];
}

@Injectable()
export class StudentsService implements OnModuleInit {
  private students: StudentRecord[] = [];
  private dataDir = path.resolve(process.cwd(), 'data');
  private dataFilePath = path.join(this.dataDir, 'students.json');

  private loadStudentsFromDisk() {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const raw = fs.readFileSync(this.dataFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.students = parsed;
        }
      }
    } catch (e) {
      console.warn('Error loading students from disk:', e);
    }
  }

  private persistStudentsToDisk() {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      fs.writeFileSync(this.dataFilePath, JSON.stringify(this.students, null, 2), 'utf-8');
    } catch (e) {
      console.warn('Error persisting students to disk:', e);
    }
  }

  async onModuleInit() {
    this.loadStudentsFromDisk();
  }

  constructor(
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService: AdmissionsService,
    @Optional() private readonly notificationGateway?: NotificationGateway,
  ) {}

  async getStudents(): Promise<StudentRecord[]> {
    return this.students;
  }

  async getStudentById(id: string): Promise<StudentRecord> {
    const found = this.students.find((s) => s.id === id || s.studentId === id || s.admissionNo === id);
    if (!found) {
      throw new NotFoundException(`Student ${id} not found`);
    }
    return found;
  }

  async createStudent(data: Partial<StudentRecord>): Promise<StudentRecord> {
    const generatedStudentId = data.studentId || `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newStudent: StudentRecord = {
      id: `std-${Date.now()}`,
      studentId: generatedStudentId,
      admissionNo: data.admissionNo || `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      rollNo: data.rollNo || `26CS${Math.floor(10 + Math.random() * 89)}`,
      name: data.name || '',
      fatherName: data.fatherName || '',
      motherName: data.motherName || '',
      photoUrl: data.photoUrl || '',
      mobile: data.mobile || '',
      whatsapp: data.whatsapp || data.mobile || '',
      email: data.email || '',
      gender: data.gender || 'Male',
      dob: data.dob || '',
      address: data.address || '',
      city: data.city || '',
      state: data.state || '',
      pincode: data.pincode || '',
      emergencyContact: data.emergencyContact || data.mobile || '',
      course: data.course || '',
      specialization: data.specialization || '',
      batch: data.batch || '',
      academicYear: data.academicYear || '',
      section: data.section || '',
      medium: data.medium || 'English',
      joiningDate: data.joiningDate || new Date().toISOString().split('T')[0],
      branch: data.branch || 'V-TECH SOLUTIONS',
      attendancePct: data.attendancePct || 100,
      status: data.status || 'Active',
      totalFee: Number(data.totalFee || 0),
      paidAmount: Number(data.paidAmount || 0),
      pendingAmount: Number(data.pendingAmount || 0),
      feeStatus: data.feeStatus || 'Pending',
      installments: data.installments || [],
      documents: data.documents || [],
      activityLogs: data.activityLogs || [
        {
          id: `log-${Date.now()}`,
          user: 'Admission Cell',
          action: `Enrolled Student Profile (${generatedStudentId})`,
          date: new Date().toLocaleDateString('en-GB'),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };

    // Prevent duplicates by studentId, admissionNo, or mobile + course
    const cleanMob = (newStudent.mobile || '').replace(/\D/g, '');
    const idx = this.students.findIndex(
      (s) =>
        s.admissionNo === newStudent.admissionNo ||
        s.studentId === newStudent.studentId ||
        (cleanMob && s.mobile && s.mobile.replace(/\D/g, '') === cleanMob && s.course === newStudent.course),
    );
    if (idx !== -1) {
      this.students[idx] = {
        ...this.students[idx],
        ...newStudent,
        studentId: this.students[idx].studentId || newStudent.studentId,
        id: this.students[idx].id,
      };
      this.persistStudentsToDisk();
      try {
        this.notificationGateway?.sendCrmEvent({
          event: 'student.updated',
          entity: 'student',
          data: this.students[idx],
        });
      } catch {}
      return this.students[idx];
    }

    this.students.unshift(newStudent);
    this.persistStudentsToDisk();
    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'student.created',
        entity: 'student',
        data: newStudent,
      });
    } catch {}
    return newStudent;
  }

  async updateStudent(id: string, data: Partial<StudentRecord>): Promise<StudentRecord> {
    const idx = this.students.findIndex((s) => s.id === id || s.studentId === id || s.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Student ${id} not found`);
    }
    this.students[idx] = { ...this.students[idx], ...data };
    const student = this.students[idx];

    // Sync updates to corresponding Admissions record (which dynamically maps and propagates to Finance)
    try {
      const admissions = await this.admissionsService.getAdmissions();
      const adm = admissions.find((a) => a.studentId === student.studentId || a.admissionNo === student.admissionNo);
      if (adm) {
        const updatedAdm: any = {};
        if (data.name) updatedAdm.studentName = data.name;
        if (data.fatherName) updatedAdm.fatherName = data.fatherName;
        if (data.motherName) updatedAdm.motherName = data.motherName;
        if (data.photoUrl) updatedAdm.photoUrl = data.photoUrl;
        if (data.mobile) updatedAdm.mobile = data.mobile;
        if (data.whatsapp) updatedAdm.whatsapp = data.whatsapp;
        if (data.email) updatedAdm.email = data.email;
        if (data.gender) updatedAdm.gender = data.gender;
        if (data.dob) updatedAdm.dob = data.dob;
        if (data.address) updatedAdm.address = data.address;
        if (data.city) updatedAdm.city = data.city;
        if (data.state) updatedAdm.state = data.state;
        if (data.pincode) updatedAdm.pincode = data.pincode;
        if (data.course) updatedAdm.course = data.course;
        if (data.specialization) updatedAdm.specialization = data.specialization;
        if (data.batch) updatedAdm.batch = data.batch;
        if (data.academicYear) updatedAdm.academicYear = data.academicYear;
        if (data.joiningDate) updatedAdm.joiningDate = data.joiningDate;
        if (data.branch) updatedAdm.branch = data.branch;
        if (data.totalFee !== undefined) updatedAdm.totalFee = data.totalFee;
        if (data.paidAmount !== undefined) updatedAdm.paidAmount = data.paidAmount;
        if (data.pendingAmount !== undefined) updatedAdm.pendingAmount = data.pendingAmount;
        if (data.feeStatus) updatedAdm.feeStatus = data.feeStatus as any;
        if (data.installments) updatedAdm.installments = data.installments;
        if (data.documents) {
          updatedAdm.documentsChecklist = data.documents.map((doc) => ({
            id: doc.id,
            name: doc.name,
            type: doc.type,
            required: false,
            status: doc.status as any,
            uploadedAt: doc.uploadedAt,
            fileUrl: doc.fileUrl,
          }));
        }
        await this.admissionsService.updateAdmission(adm.id, updatedAdm);
      }
    } catch (e) {
      console.error("Error syncing student update to admissions:", e);
    }

    this.persistStudentsToDisk();
    try {
      this.notificationGateway?.sendCrmEvent({
        event: 'student.updated',
        entity: 'student',
        data: student,
      });
    } catch {}
    return student;
  }
}
