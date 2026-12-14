import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  DemoRequestStatus as PrismaDemoRequestStatus,
  Prisma,
  SubscriptionStatus,
} from '@prisma/client';
import {
  AuthenticatedPrincipal,
  CustomerDashboardSummary,
  CustomerDemoItem,
  CustomerSubscriptionsResponse,
  DemoRequestStatus,
  PaginationMeta,
} from '@softmart/contracts';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CustomerPortalService {
  constructor(private readonly prisma: PrismaService) {}

  private requireCompanyId(principal: AuthenticatedPrincipal): string {
    if (!principal.companyId) {
      throw new ForbiddenException('Manufacturing buyer company membership is required.');
    }
    return principal.companyId;
  }

  async getDashboard(principal: AuthenticatedPrincipal): Promise<CustomerDashboardSummary> {
    const companyId = this.requireCompanyId(principal);

    const company = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      throw new NotFoundException('Buyer company not found.');
    }

    const [
      activeSubscriptions,
      subAgg,
      openDemoRequests,
      totalDemoRequests,
      teamMemberCount,
      unreadNotifications,
    ] = await Promise.all([
      this.prisma.subscription.count({
        where: { companyId, status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] } },
      }),
      this.prisma.subscription.aggregate({
        where: { companyId, status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] } },
        _sum: { contractValueInr: true },
      }),
      this.prisma.demoRequest.count({
        where: {
          companyId,
          status: {
            in: [PrismaDemoRequestStatus.REQUESTED, PrismaDemoRequestStatus.SCHEDULED],
          },
        },
      }),
      this.prisma.demoRequest.count({ where: { companyId } }),
      this.prisma.companyMember.count({ where: { companyId } }),
      this.prisma.notification.count({
        where: { userId: principal.userId, isRead: false },
      }),
    ]);

    return {
      companyId: company.id,
      companyName: company.legalName,
      city: company.city,
      state: company.state,
      metrics: {
        activeSubscriptions,
        totalContractValueInr: Number(subAgg._sum.contractValueInr ?? 0),
        openDemoRequests,
        totalDemoRequests,
        teamMemberCount,
        unreadNotifications,
      },
    };
  }

  async listSubscriptions(
    principal: AuthenticatedPrincipal,
    query: PaginationQueryDto,
  ): Promise<CustomerSubscriptionsResponse> {
    const companyId = this.requireCompanyId(principal);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.SubscriptionWhereInput = { companyId };

    const [items, totalItems] = await Promise.all([
      this.prisma.subscription.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startedAt: 'desc' },
        include: {
          product: { select: { id: true, name: true, slug: true } },
          vendor: { select: { displayName: true, slug: true } },
          plan: { select: { name: true } },
        },
      }),
      this.prisma.subscription.count({ where }),
    ]);

    return {
      items: items.map((s) => ({
        id: s.id,
        productId: s.product.id,
        productName: s.product.name,
        productSlug: s.product.slug,
        vendorName: s.vendor.displayName,
        vendorSlug: s.vendor.slug,
        planName: s.plan.name,
        externalSubscriptionId: s.externalSubscriptionId,
        status: s.status,
        seatCount: s.seatCount,
        contractValueInr: Number(s.contractValueInr),
        startedAt: s.startedAt.toISOString(),
        currentPeriodEnd: s.currentPeriodEnd.toISOString(),
      })),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async listDemos(
    principal: AuthenticatedPrincipal,
    query: PaginationQueryDto,
  ): Promise<{ items: CustomerDemoItem[]; meta: PaginationMeta }> {
    const companyId = this.requireCompanyId(principal);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.DemoRequestWhereInput = { companyId };

    const [items, totalItems] = await Promise.all([
      this.prisma.demoRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: { select: { id: true, name: true, slug: true } },
          vendor: { select: { displayName: true, slug: true } },
        },
      }),
      this.prisma.demoRequest.count({ where }),
    ]);

    return {
      items: items.map((d) => ({
        id: d.id,
        productId: d.product.id,
        productName: d.product.name,
        productSlug: d.product.slug,
        vendorName: d.vendor.displayName,
        vendorSlug: d.vendor.slug,
        contactName: d.contactName,
        contactEmail: d.contactEmail,
        plantCount: d.plantCount,
        preferredSlot: d.preferredSlot,
        status: d.status as unknown as DemoRequestStatus,
        vendorNotes: d.vendorNotes,
        scheduledAt: d.scheduledAt ? d.scheduledAt.toISOString() : null,
        createdAt: d.createdAt.toISOString(),
      })),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }
}
