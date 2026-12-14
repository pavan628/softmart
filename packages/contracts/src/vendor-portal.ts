import {
  ApprovalStatus,
  BillingCycle,
  CommissionStatus,
  DemoRequestStatus,
  DeploymentModel,
  PaginationMeta,
  ProductStatus,
} from './index';

export interface VendorDashboardSummary {
  vendorId: string;
  vendorName: string;
  approvalStatus: ApprovalStatus;
  defaultCommissionRateBps: number;
  metrics: {
    totalProducts: number;
    publishedProducts: number;
    pendingReviewProducts: number;
    openLeads: number;
    totalLeads: number;
    activeSubscriptions: number;
    totalSubscriptionValueInr: number;
    totalVerifiedCommissionInr: number;
    pendingCommissionInr: number;
  };
}

export interface VendorProductItem {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  categoryId: string;
  categoryName: string;
  deploymentModel: DeploymentModel;
  targetSegment: string;
  gstCompliant: boolean;
  status: ProductStatus;
  vendorCheckoutUrl: string;
  averageRating: number;
  reviewCount: number;
  featureCount: number;
  planCount: number;
  startingPriceInr: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVendorProductRequest {
  categoryId: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  deploymentModel: DeploymentModel;
  targetSegment: string;
  gstCompliant: boolean;
  vendorCheckoutUrl: string;
  demoVideoUrl?: string;
}

export interface UpdateVendorProductRequest {
  name?: string;
  tagline?: string;
  description?: string;
  deploymentModel?: DeploymentModel;
  targetSegment?: string;
  gstCompliant?: boolean;
  vendorCheckoutUrl?: string;
  demoVideoUrl?: string;
}

export interface CreateSubscriptionPlanRequest {
  name: string;
  code: string;
  billingCycle: BillingCycle;
  priceInr: number;
  minSeats: number;
  maxSeats?: number;
  trialDays: number;
  featuresSummary?: string[];
}

export interface CreateProductFeatureRequest {
  title: string;
  description?: string;
  categoryTag?: string;
  isHighlight?: boolean;
}

export interface VendorLeadItem {
  id: string;
  productId: string;
  productName: string;
  companyId: string;
  companyName: string;
  companyCity: string;
  companyState: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  plantCount: number | null;
  preferredSlot: string | null;
  requirements: string | null;
  status: DemoRequestStatus;
  vendorNotes: string | null;
  scheduledAt: string | null;
  createdAt: string;
}

export interface UpdateVendorLeadRequest {
  status: DemoRequestStatus;
  vendorNotes?: string;
  scheduledAt?: string;
}

export interface VendorSubscriptionReportItem {
  id: string;
  companyName: string;
  productName: string;
  planName: string;
  externalSubscriptionId: string;
  status: string;
  seatCount: number;
  contractValueInr: number;
  startedAt: string;
  currentPeriodEnd: string;
}

export interface VendorSubscriptionsReportResponse {
  items: VendorSubscriptionReportItem[];
  meta: PaginationMeta;
  summary: {
    activeCount: number;
    trialCount: number;
    totalContractValueInr: number;
  };
}

export interface VendorCommissionReportItem {
  id: string;
  paymentId: string;
  companyName: string;
  grossAmountInr: number;
  commissionRateBps: number;
  commissionAmountInr: number;
  status: CommissionStatus;
  calculatedAt: string;
  settledAt: string | null;
}

export interface VendorCommissionsReportResponse {
  items: VendorCommissionReportItem[];
  meta: PaginationMeta;
  summary: {
    activeRateBps: number;
    totalGrossInr: number;
    totalCommissionInr: number;
    pendingCommissionInr: number;
    settledCommissionInr: number;
  };
}
