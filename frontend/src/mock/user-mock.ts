export interface UserRecord {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  mobile: string;
  alternateMobile?: string;
  gender?: string;
  dateOfBirth?: string;
  profilePhoto?: string;
  organization: string;
  branch: string;
  branchId?: string;
  designation: string;
  username: string;
  sendWelcomeEmail?: boolean;
  forcePasswordChange?: boolean;
  status: "Active" | "Inactive";
  roleTemplate: string;
  permissionTemplateId?: string;
  lastLogin: string;
  joiningDate?: string;
  customPermissions?: any;
}

export interface UserSession {
  id: string;
  device: string;
  ipAddress: string;
  location: string;
  loginTime: string;
  isCurrent: boolean;
}

export interface UserActivityLog {
  id: string;
  userName: string;
  employeeId: string;
  action: string;
  details: string;
  ipAddress: string;
  timestamp: string;
  status: "Success" | "Failed";
}

export const mockUsers: UserRecord[] = [];

export const mockUserSessions: UserSession[] = [];

export const mockUserActivityLogs: UserActivityLog[] = [];

export const MOCK_ORGANIZATIONS: string[] = [];

export const MOCK_BRANCHES: string[] = [];

export const MOCK_ROLES = [
  "Branch Admin",
  "Counselor",
  "Telecaller",
  "Accountant",
  "Admission Exec",
  "Receptionist"
];
