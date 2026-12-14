import { DemoRequestStatus, PaginationMeta } from './index';

export interface CustomerDashboardSummary {
  companyId: string;
  companyName: string;
  city: string;
  state: string;
  metrics: {
    activeSubscriptions: number;
    totalContractValueInr: number;
    openDemoRequests: number;
    totalDemoRequests: number;
    teamMemberCount: number;
    unreadNotifications: number;
  };
}

export interface CustomerSubscriptionItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  vendorName: string;
  vendorSlug: string;
  planName: string;
  externalSubscriptionId: string;
  status: string;
  seatCount: number;
  contractValueInr: number;
  startedAt: string;
  currentPeriodEnd: string;
}

export interface CustomerSubscriptionsResponse {
  items: CustomerSubscriptionItem[];
  meta: PaginationMeta;
}

export interface CustomerDemoItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  vendorName: string;
  vendorSlug: string;
  contactName: string;
  contactEmail: string;
  plantCount: number | null;
  preferredSlot: string | null;
  status: DemoRequestStatus;
  vendorNotes: string | null;
  scheduledAt: string | null;
  createdAt: string;
}

export interface CreateReviewRequest {
  productId: string;
  rating: number;
  title: string;
  pros?: string;
  cons?: string;
  body: string;
}

export interface CustomerReviewItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  rating: number;
  title: string;
  pros: string | null;
  cons: string | null;
  body: string;
  isVerifiedBuyer: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  isRead: boolean;
  actionUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsListResponse {
  items: NotificationItem[];
  meta: PaginationMeta;
  unreadCount: number;
}
