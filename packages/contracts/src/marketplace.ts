import { BillingCycle, PaginationMeta, ProductStatus } from './index';

export type DeploymentModel = 'CLOUD' | 'ON_PREMISE' | 'HYBRID';
export type DemoRequestStatus = 'REQUESTED' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  productCount: number;
}

export interface ProductFeatureItem {
  id: string;
  title: string;
  description: string | null;
  categoryTag: string | null;
  isHighlight: boolean;
  displayOrder: number;
}

export interface SubscriptionPlanItem {
  id: string;
  name: string;
  code: string;
  billingCycle: BillingCycle;
  priceInr: number;
  currency: string;
  minSeats: number;
  maxSeats: number | null;
  trialDays: number;
  featuresSummary: string[];
  displayOrder: number;
}

export interface ProductReviewItem {
  id: string;
  rating: number;
  title: string;
  pros: string | null;
  cons: string | null;
  body: string;
  isVerifiedBuyer: boolean;
  companyName: string;
  authorName: string;
  createdAt: string;
}

export interface PublicVendorCard {
  id: string;
  displayName: string;
  slug: string;
  description: string | null;
  websiteUrl: string;
  headquartersCity: string | null;
  headquartersState: string | null;
}

export interface ProductCardItem {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  deploymentModel: DeploymentModel;
  targetSegment: string;
  gstCompliant: boolean;
  status: ProductStatus;
  averageRating: number;
  reviewCount: number;
  startingPriceInr: number | null;
  startingBillingCycle: BillingCycle | null;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  vendor: {
    id: string;
    displayName: string;
    slug: string;
    headquartersCity: string | null;
    headquartersState: string | null;
  };
  highlights: string[];
}

export interface ProductDetailItem extends ProductCardItem {
  description: string;
  vendorCheckoutUrl: string;
  demoVideoUrl: string | null;
  features: ProductFeatureItem[];
  plans: SubscriptionPlanItem[];
  reviews: ProductReviewItem[];
}

export interface PublicVendorProfile extends PublicVendorCard {
  legalName: string;
  supportEmail: string;
  products: ProductCardItem[];
}

export interface ProductCatalogueResponse {
  items: ProductCardItem[];
  meta: PaginationMeta;
}

export interface CreateDemoRequestPayload {
  productId: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  plantCount?: number;
  preferredSlot?: string;
  requirements?: string;
}

export interface DemoRequestItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  vendorId: string;
  vendorName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  plantCount: number | null;
  preferredSlot: string | null;
  requirements: string | null;
  status: DemoRequestStatus;
  createdAt: string;
}
