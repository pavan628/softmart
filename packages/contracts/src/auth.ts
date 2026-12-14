export enum UserRole {
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
  PLATFORM_FINANCE = 'PLATFORM_FINANCE',
  CUSTOMER_ADMIN = 'CUSTOMER_ADMIN',
  CUSTOMER_MEMBER = 'CUSTOMER_MEMBER',
  VENDOR_ADMIN = 'VENDOR_ADMIN',
  VENDOR_MEMBER = 'VENDOR_MEMBER',
}

export enum TenantType {
  PLATFORM = 'PLATFORM',
  CUSTOMER_COMPANY = 'CUSTOMER_COMPANY',
  VENDOR = 'VENDOR',
}

export interface AuthenticatedPrincipal {
  userId: string;
  firebaseUid: string;
  email: string;
  fullName: string;
  role: UserRole;
  tenantType: TenantType;
  companyId: string | null;
  vendorId: string | null;
}

export interface AuthSessionResponse {
  authenticated: boolean;
  principal: AuthenticatedPrincipal | null;
  onboardingRequired: boolean;
}

export interface SyncAuthRequest {
  fullName?: string;
  phone?: string;
}

export interface DevAuthPersona {
  token: string;
  email: string;
  fullName: string;
  role: UserRole;
  tenantLabel: string;
}
