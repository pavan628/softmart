export const SOFTMART_OWNER = 'Datainseek Technologies Pvt. Ltd.';
export const DEFAULT_COMMISSION_RATE_BPS = 1500; // 15.00% configurable referral commission
export const DEFAULT_CURRENCY = 'INR';

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

export enum ProductStatus {
  DRAFT = 'DRAFT',
  PENDING_REVIEW = 'PENDING_REVIEW',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum BillingCycle {
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  ANNUAL = 'ANNUAL',
  CUSTOM = 'CUSTOM',
}

export enum ReferralStatus {
  CLICKED = 'CLICKED',
  LEAD_SUBMITTED = 'LEAD_SUBMITTED',
  TRIAL_STARTED = 'TRIAL_STARTED',
  CONVERTED = 'CONVERTED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentVerificationStatus {
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
  VERIFIED = 'VERIFIED',
  DISPUTED = 'DISPUTED',
  REFUNDED = 'REFUNDED',
  REVERSED = 'REVERSED',
}

export enum CommissionStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  SETTLED = 'SETTLED',
  REVERSED = 'REVERSED',
}

export const MANUFACTURING_CATEGORY_SLUGS = [
  'manufacturing-erp',
  'inventory-wms',
  'hr-payroll',
  'b2b-crm',
  'quality-management',
  'plant-analytics',
  'ai-automation',
] as const;

export type ManufacturingCategorySlug = (typeof MANUFACTURING_CATEGORY_SLUGS)[number];
