import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CommissionStatus as PrismaCommissionStatus,
  DemoRequestStatus as PrismaDemoRequestStatus,
  Prisma,
  ProductStatus as PrismaProductStatus,
  SubscriptionStatus,
} from '@prisma/client';
import {
  ApprovalStatus,
  AuthenticatedPrincipal,
  CommissionStatus,
  DemoRequestStatus,
  DeploymentModel,
  PaginationMeta,
  ProductStatus,
  VendorCommissionsReportResponse,
  VendorDashboardSummary,
  VendorLeadItem,
  VendorProductItem,
  VendorSubscriptionsReportResponse,
} from '@softmart/contracts';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  CreateProductFeatureDto,
  CreateSubscriptionPlanDto,
  CreateVendorProductDto,
  ListVendorCommissionsQueryDto,
  ListVendorLeadsQueryDto,
  ListVendorProductsQueryDto,
  UpdateVendorLeadDto,
  UpdateVendorProductDto,
} from './dto/vendor-portal.dto';

@Injectable()
export class VendorPortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private requireVendorId(principal: AuthenticatedPrincipal): string {
    if (!principal.vendorId) {
      throw new ForbiddenException('Vendor workspace membership is required.');
    }
    return principal.vendorId;
  }

  async getDashboard(principal: AuthenticatedPrincipal): Promise<VendorDashboardSummary> {
    const vendorId = this.requireVendorId(principal);

    const vendor = await this.prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) {
      throw new NotFoundException('Vendor workspace not found.');
    }

    const [
      totalProducts,
      publishedProducts,
      pendingReviewProducts,
      totalLeads,
      openLeads,
      activeSubscriptions,
      subAgg,
      verifiedCommissionAgg,
      pendingCommissionAgg,
    ] = await Promise.all([
      this.prisma.product.count({ where: { vendorId } }),
      this.prisma.product.count({
        where: { vendorId, status: PrismaProductStatus.PUBLISHED },
      }),
      this.prisma.product.count({
        where: { vendorId, status: PrismaProductStatus.PENDING_REVIEW },
      }),
      this.prisma.demoRequest.count({ where: { vendorId } }),
      this.prisma.demoRequest.count({
        where: {
          vendorId,
          status: {
            in: [PrismaDemoRequestStatus.REQUESTED, PrismaDemoRequestStatus.SCHEDULED],
          },
        },
      }),
      this.prisma.subscription.count({
        where: { vendorId, status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.subscription.aggregate({
        where: { vendorId, status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] } },
        _sum: { contractValueInr: true },
      }),
      this.prisma.commission.aggregate({
        where: {
          vendorId,
          status: { in: [PrismaCommissionStatus.APPROVED, PrismaCommissionStatus.SETTLED] },
        },
        _sum: { commissionAmountInr: true },
      }),
      this.prisma.commission.aggregate({
        where: { vendorId, status: PrismaCommissionStatus.PENDING },
        _sum: { commissionAmountInr: true },
      }),
    ]);

    return {
      vendorId: vendor.id,
      vendorName: vendor.displayName,
      approvalStatus: vendor.approvalStatus as unknown as ApprovalStatus,
      defaultCommissionRateBps: vendor.defaultCommissionRateBps,
      metrics: {
        totalProducts,
        publishedProducts,
        pendingReviewProducts,
        openLeads,
        totalLeads,
        activeSubscriptions,
        totalSubscriptionValueInr: Number(subAgg._sum.contractValueInr ?? 0),
        totalVerifiedCommissionInr: Number(verifiedCommissionAgg._sum.commissionAmountInr ?? 0),
        pendingCommissionInr: Number(pendingCommissionAgg._sum.commissionAmountInr ?? 0),
      },
    };
  }

  async listProducts(
    principal: AuthenticatedPrincipal,
    query: ListVendorProductsQueryDto,
  ): Promise<{ items: VendorProductItem[]; meta: PaginationMeta }> {
    const vendorId = this.requireVendorId(principal);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      vendorId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { tagline: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [products, totalItems] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          category: { select: { id: true, name: true } },
          _count: { select: { features: true, plans: true } },
          plans: {
            where: { isActive: true },
            orderBy: { priceInr: 'asc' },
            take: 1,
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: products.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        tagline: p.tagline,
        description: p.description,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        deploymentModel: p.deploymentModel as unknown as DeploymentModel,
        targetSegment: p.targetSegment,
        gstCompliant: p.gstCompliant,
        status: p.status as unknown as ProductStatus,
        vendorCheckoutUrl: p.vendorCheckoutUrl,
        averageRating: Number(p.averageRating),
        reviewCount: p.reviewCount,
        featureCount: p._count.features,
        planCount: p._count.plans,
        startingPriceInr: p.plans[0] ? Number(p.plans[0].priceInr) : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async createProduct(
    principal: AuthenticatedPrincipal,
    dto: CreateVendorProductDto,
  ): Promise<VendorProductItem> {
    const vendorId = this.requireVendorId(principal);

    const [existingSlug, category] = await Promise.all([
      this.prisma.product.findUnique({ where: { slug: dto.slug } }),
      this.prisma.category.findFirst({ where: { id: dto.categoryId, isActive: true } }),
    ]);

    if (existingSlug) {
      throw new ConflictException(`Product slug "${dto.slug}" is already in use.`);
    }
    if (!category) {
      throw new NotFoundException('Active category not found.');
    }

    const created = await this.prisma.product.create({
      data: {
        vendorId,
        categoryId: dto.categoryId,
        name: dto.name,
        slug: dto.slug,
        tagline: dto.tagline,
        description: dto.description,
        deploymentModel: dto.deploymentModel,
        targetSegment: dto.targetSegment,
        gstCompliant: dto.gstCompliant,
        vendorCheckoutUrl: dto.vendorCheckoutUrl,
        demoVideoUrl: dto.demoVideoUrl,
        status: PrismaProductStatus.DRAFT,
      },
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { features: true, plans: true } },
      },
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'VENDOR_PRODUCT_CREATED',
      entityType: 'product',
      entityId: created.id,
      metadata: { vendorId, slug: created.slug },
    });

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      tagline: created.tagline,
      description: created.description,
      categoryId: created.categoryId,
      categoryName: created.category.name,
      deploymentModel: created.deploymentModel as unknown as DeploymentModel,
      targetSegment: created.targetSegment,
      gstCompliant: created.gstCompliant,
      status: created.status as unknown as ProductStatus,
      vendorCheckoutUrl: created.vendorCheckoutUrl,
      averageRating: Number(created.averageRating),
      reviewCount: created.reviewCount,
      featureCount: created._count.features,
      planCount: created._count.plans,
      startingPriceInr: null,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  private async getOwnedProduct(vendorId: string, productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      throw new NotFoundException('Product not found.');
    }
    if (product.vendorId !== vendorId) {
      throw new ForbiddenException('You do not have access to another vendor’s product.');
    }
    return product;
  }

  async updateProduct(
    principal: AuthenticatedPrincipal,
    productId: string,
    dto: UpdateVendorProductDto,
  ): Promise<VendorProductItem> {
    const vendorId = this.requireVendorId(principal);
    await this.getOwnedProduct(vendorId, productId);

    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.tagline !== undefined ? { tagline: dto.tagline } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.deploymentModel !== undefined ? { deploymentModel: dto.deploymentModel } : {}),
        ...(dto.targetSegment !== undefined ? { targetSegment: dto.targetSegment } : {}),
        ...(dto.gstCompliant !== undefined ? { gstCompliant: dto.gstCompliant } : {}),
        ...(dto.vendorCheckoutUrl !== undefined
          ? { vendorCheckoutUrl: dto.vendorCheckoutUrl }
          : {}),
        ...(dto.demoVideoUrl !== undefined ? { demoVideoUrl: dto.demoVideoUrl } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { features: true, plans: true } },
        plans: { where: { isActive: true }, orderBy: { priceInr: 'asc' }, take: 1 },
      },
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'VENDOR_PRODUCT_UPDATED',
      entityType: 'product',
      entityId: productId,
      metadata: { vendorId },
    });

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      tagline: updated.tagline,
      description: updated.description,
      categoryId: updated.categoryId,
      categoryName: updated.category.name,
      deploymentModel: updated.deploymentModel as unknown as DeploymentModel,
      targetSegment: updated.targetSegment,
      gstCompliant: updated.gstCompliant,
      status: updated.status as unknown as ProductStatus,
      vendorCheckoutUrl: updated.vendorCheckoutUrl,
      averageRating: Number(updated.averageRating),
      reviewCount: updated.reviewCount,
      featureCount: updated._count.features,
      planCount: updated._count.plans,
      startingPriceInr: updated.plans[0] ? Number(updated.plans[0].priceInr) : null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async submitProductForReview(
    principal: AuthenticatedPrincipal,
    productId: string,
  ): Promise<{ id: string; status: ProductStatus }> {
    const vendorId = this.requireVendorId(principal);
    const product = await this.getOwnedProduct(vendorId, productId);

    if (
      product.status !== PrismaProductStatus.DRAFT &&
      product.status !== PrismaProductStatus.ARCHIVED
    ) {
      throw new BadRequestException(
        `Product in status "${product.status}" cannot be submitted for review.`,
      );
    }

    const activePlanCount = await this.prisma.subscriptionPlan.count({
      where: { productId, isActive: true },
    });
    if (activePlanCount === 0) {
      throw new BadRequestException(
        'Add at least one active INR subscription plan before submitting for review.',
      );
    }

    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: { status: PrismaProductStatus.PENDING_REVIEW },
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'VENDOR_PRODUCT_SUBMITTED',
      entityType: 'product',
      entityId: productId,
      metadata: { vendorId },
    });

    return {
      id: updated.id,
      status: updated.status as unknown as ProductStatus,
    };
  }

  async addSubscriptionPlan(
    principal: AuthenticatedPrincipal,
    productId: string,
    dto: CreateSubscriptionPlanDto,
  ) {
    const vendorId = this.requireVendorId(principal);
    await this.getOwnedProduct(vendorId, productId);

    if (dto.maxSeats !== undefined && dto.maxSeats < dto.minSeats) {
      throw new BadRequestException('maxSeats cannot be less than minSeats.');
    }

    const plan = await this.prisma.subscriptionPlan.upsert({
      where: { productId_code: { productId, code: dto.code } },
      update: {
        name: dto.name,
        billingCycle: dto.billingCycle,
        priceInr: dto.priceInr,
        minSeats: dto.minSeats,
        maxSeats: dto.maxSeats,
        trialDays: dto.trialDays,
        featuresSummary: dto.featuresSummary ?? [],
        isActive: true,
      },
      create: {
        productId,
        name: dto.name,
        code: dto.code,
        billingCycle: dto.billingCycle,
        priceInr: dto.priceInr,
        currency: 'INR',
        minSeats: dto.minSeats,
        maxSeats: dto.maxSeats,
        trialDays: dto.trialDays,
        featuresSummary: dto.featuresSummary ?? [],
      },
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'VENDOR_PLAN_SAVED',
      entityType: 'subscription_plan',
      entityId: plan.id,
      metadata: { vendorId, productId, code: plan.code, priceInr: Number(plan.priceInr) },
    });

    return {
      id: plan.id,
      name: plan.name,
      code: plan.code,
      billingCycle: plan.billingCycle,
      priceInr: Number(plan.priceInr),
      currency: plan.currency,
      minSeats: plan.minSeats,
      maxSeats: plan.maxSeats,
      trialDays: plan.trialDays,
    };
  }

  async addProductFeature(
    principal: AuthenticatedPrincipal,
    productId: string,
    dto: CreateProductFeatureDto,
  ) {
    const vendorId = this.requireVendorId(principal);
    await this.getOwnedProduct(vendorId, productId);

    const existingCount = await this.prisma.productFeature.count({ where: { productId } });

    const feature = await this.prisma.productFeature.create({
      data: {
        productId,
        title: dto.title,
        description: dto.description,
        categoryTag: dto.categoryTag,
        isHighlight: dto.isHighlight ?? false,
        displayOrder: existingCount + 1,
      },
    });

    return {
      id: feature.id,
      title: feature.title,
      categoryTag: feature.categoryTag,
      isHighlight: feature.isHighlight,
      displayOrder: feature.displayOrder,
    };
  }

  async listLeads(
    principal: AuthenticatedPrincipal,
    query: ListVendorLeadsQueryDto,
  ): Promise<{ items: VendorLeadItem[]; meta: PaginationMeta }> {
    const vendorId = this.requireVendorId(principal);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.DemoRequestWhereInput = {
      vendorId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { contactName: { contains: query.search, mode: 'insensitive' } },
              { contactEmail: { contains: query.search, mode: 'insensitive' } },
              { company: { legalName: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [leads, totalItems] = await Promise.all([
      this.prisma.demoRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: { select: { name: true } },
          company: { select: { legalName: true, city: true, state: true } },
        },
      }),
      this.prisma.demoRequest.count({ where }),
    ]);

    return {
      items: leads.map((lead) => ({
        id: lead.id,
        productId: lead.productId,
        productName: lead.product.name,
        companyId: lead.companyId,
        companyName: lead.company.legalName,
        companyCity: lead.company.city,
        companyState: lead.company.state,
        contactName: lead.contactName,
        contactEmail: lead.contactEmail,
        contactPhone: lead.contactPhone,
        plantCount: lead.plantCount,
        preferredSlot: lead.preferredSlot,
        requirements: lead.requirements,
        status: lead.status as unknown as DemoRequestStatus,
        vendorNotes: lead.vendorNotes,
        scheduledAt: lead.scheduledAt ? lead.scheduledAt.toISOString() : null,
        createdAt: lead.createdAt.toISOString(),
      })),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async updateLead(
    principal: AuthenticatedPrincipal,
    leadId: string,
    dto: UpdateVendorLeadDto,
  ): Promise<VendorLeadItem> {
    const vendorId = this.requireVendorId(principal);

    const existing = await this.prisma.demoRequest.findUnique({ where: { id: leadId } });
    if (!existing) {
      throw new NotFoundException('Lead not found.');
    }
    if (existing.vendorId !== vendorId) {
      throw new ForbiddenException('Cross-vendor lead access is prohibited.');
    }

    const updated = await this.prisma.demoRequest.update({
      where: { id: leadId },
      data: {
        status: dto.status,
        ...(dto.vendorNotes !== undefined ? { vendorNotes: dto.vendorNotes } : {}),
        ...(dto.scheduledAt !== undefined ? { scheduledAt: new Date(dto.scheduledAt) } : {}),
      },
      include: {
        product: { select: { name: true } },
        company: { select: { legalName: true, city: true, state: true } },
      },
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'VENDOR_LEAD_UPDATED',
      entityType: 'demo_request',
      entityId: leadId,
      metadata: { vendorId, status: dto.status },
    });

    return {
      id: updated.id,
      productId: updated.productId,
      productName: updated.product.name,
      companyId: updated.companyId,
      companyName: updated.company.legalName,
      companyCity: updated.company.city,
      companyState: updated.company.state,
      contactName: updated.contactName,
      contactEmail: updated.contactEmail,
      contactPhone: updated.contactPhone,
      plantCount: updated.plantCount,
      preferredSlot: updated.preferredSlot,
      requirements: updated.requirements,
      status: updated.status as unknown as DemoRequestStatus,
      vendorNotes: updated.vendorNotes,
      scheduledAt: updated.scheduledAt ? updated.scheduledAt.toISOString() : null,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async getSubscriptionsReport(
    principal: AuthenticatedPrincipal,
    query: PaginationQueryDto,
  ): Promise<VendorSubscriptionsReportResponse> {
    const vendorId = this.requireVendorId(principal);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.SubscriptionWhereInput = { vendorId };

    const [items, totalItems, activeCount, trialCount, valueAgg] = await Promise.all([
      this.prisma.subscription.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startedAt: 'desc' },
        include: {
          company: { select: { legalName: true } },
          product: { select: { name: true } },
          plan: { select: { name: true } },
        },
      }),
      this.prisma.subscription.count({ where }),
      this.prisma.subscription.count({
        where: { vendorId, status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.subscription.count({
        where: { vendorId, status: SubscriptionStatus.TRIAL },
      }),
      this.prisma.subscription.aggregate({
        where: { vendorId, status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] } },
        _sum: { contractValueInr: true },
      }),
    ]);

    return {
      items: items.map((s) => ({
        id: s.id,
        companyName: s.company.legalName,
        productName: s.product.name,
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
      summary: {
        activeCount,
        trialCount,
        totalContractValueInr: Number(valueAgg._sum.contractValueInr ?? 0),
      },
    };
  }

  async getCommissionsReport(
    principal: AuthenticatedPrincipal,
    query: ListVendorCommissionsQueryDto,
  ): Promise<VendorCommissionsReportResponse> {
    const vendorId = this.requireVendorId(principal);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.CommissionWhereInput = {
      vendorId,
      ...(query.status ? { status: query.status } : {}),
    };

    const [vendor, activeAgreement, items, totalItems, totalAgg, pendingAgg, settledAgg] =
      await Promise.all([
        this.prisma.vendor.findUnique({
          where: { id: vendorId },
          select: { defaultCommissionRateBps: true },
        }),
        this.prisma.commissionAgreement.findFirst({
          where: { vendorId, isActive: true },
          orderBy: { effectiveFrom: 'desc' },
        }),
        this.prisma.commission.findMany({
          where,
          skip,
          take: limit,
          orderBy: { calculatedAt: 'desc' },
          include: { company: { select: { legalName: true } } },
        }),
        this.prisma.commission.count({ where }),
        this.prisma.commission.aggregate({
          where: { vendorId, status: { not: PrismaCommissionStatus.REVERSED } },
          _sum: { grossAmountInr: true, commissionAmountInr: true },
        }),
        this.prisma.commission.aggregate({
          where: { vendorId, status: PrismaCommissionStatus.PENDING },
          _sum: { commissionAmountInr: true },
        }),
        this.prisma.commission.aggregate({
          where: { vendorId, status: PrismaCommissionStatus.SETTLED },
          _sum: { commissionAmountInr: true },
        }),
      ]);

    return {
      items: items.map((c) => ({
        id: c.id,
        paymentId: c.paymentId,
        companyName: c.company.legalName,
        grossAmountInr: Number(c.grossAmountInr),
        commissionRateBps: c.commissionRateBps,
        commissionAmountInr: Number(c.commissionAmountInr),
        status: c.status as unknown as CommissionStatus,
        calculatedAt: c.calculatedAt.toISOString(),
        settledAt: c.settledAt ? c.settledAt.toISOString() : null,
      })),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
      summary: {
        activeRateBps:
          activeAgreement?.commissionRateBps ?? vendor?.defaultCommissionRateBps ?? 1500,
        totalGrossInr: Number(totalAgg._sum.grossAmountInr ?? 0),
        totalCommissionInr: Number(totalAgg._sum.commissionAmountInr ?? 0),
        pendingCommissionInr: Number(pendingAgg._sum.commissionAmountInr ?? 0),
        settledCommissionInr: Number(settledAgg._sum.commissionAmountInr ?? 0),
      },
    };
  }
}
