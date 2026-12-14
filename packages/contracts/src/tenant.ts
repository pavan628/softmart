import { UserRole } from './auth';
import { ApprovalStatus } from './domain';

export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface CompanySummary {
  id: string;
  legalName: string;
  tradeName: string | null;
  gstin: string | null;
  pan: string | null;
  gstinVerified: boolean;
  industrySector: string;
  billingEmail: string | null;
  city: string;
  state: string;
  employeeCount: number | null;
  websiteUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CompanyMemberSummary {
  id: string;
  companyId: string;
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  jobTitle: string | null;
  isPrimary: boolean;
  createdAt: string;
}

export interface CreateCompanyRequest {
  legalName: string;
  tradeName?: string;
  gstin?: string;
  pan?: string;
  industrySector: string;
  billingEmail?: string;
  city: string;
  state: string;
  employeeCount?: number;
  websiteUrl?: string;
  jobTitle?: string;
}

export interface UpdateCompanyRequest {
  tradeName?: string;
  billingEmail?: string;
  industrySector?: string;
  city?: string;
  state?: string;
  employeeCount?: number;
  websiteUrl?: string;
}

export interface AddCompanyMemberRequest {
  email: string;
  fullName: string;
  jobTitle?: string;
  role: UserRole.CUSTOMER_ADMIN | UserRole.CUSTOMER_MEMBER;
}

export interface VendorSummary {
  id: string;
  legalName: string;
  displayName: string;
  slug: string;
  gstin: string | null;
  supportEmail: string;
  websiteUrl: string;
  description: string | null;
  headquartersCity: string | null;
  headquartersState: string | null;
  defaultCommissionRateBps: number;
  approvalStatus: ApprovalStatus;
  createdAt: string;
}

export interface VendorMemberSummary {
  id: string;
  vendorId: string;
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  jobTitle: string | null;
  isPrimary: boolean;
  createdAt: string;
}

export interface RegisterVendorRequest {
  legalName: string;
  displayName: string;
  slug: string;
  gstin?: string;
  supportEmail: string;
  websiteUrl: string;
  description?: string;
  headquartersCity?: string;
  headquartersState?: string;
  jobTitle?: string;
}

export interface AddVendorMemberRequest {
  email: string;
  fullName: string;
  jobTitle?: string;
  role: UserRole.VENDOR_ADMIN | UserRole.VENDOR_MEMBER;
}
