import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ProductStatus, ReviewStatus, SubscriptionStatus } from '@prisma/client';
import { AuthenticatedPrincipal, CustomerReviewItem } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private requireCompanyId(principal: AuthenticatedPrincipal): string {
    if (!principal.companyId) {
      throw new ForbiddenException(
        'Manufacturing buyer company membership is required to submit reviews.',
      );
    }
    return principal.companyId;
  }

  async upsertReview(
    principal: AuthenticatedPrincipal,
    dto: CreateReviewDto,
  ): Promise<CustomerReviewItem> {
    const companyId = this.requireCompanyId(principal);

    const product = await this.prisma.product.findFirst({
      where: {
        id: dto.productId,
        status: ProductStatus.PUBLISHED,
        vendor: { approvalStatus: ApprovalStatus.APPROVED },
      },
      select: { id: true, name: true, slug: true },
    });

    if (!product) {
      throw new NotFoundException('Published product not found.');
    }

    const activeSubscription = await this.prisma.subscription.findFirst({
      where: {
        companyId,
        productId: dto.productId,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] },
      },
      select: { id: true },
    });

    const isVerifiedBuyer = Boolean(activeSubscription);

    const review = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.review.upsert({
        where: {
          productId_companyId_authorUserId: {
            productId: dto.productId,
            companyId,
            authorUserId: principal.userId,
          },
        },
        update: {
          rating: dto.rating,
          title: dto.title,
          pros: dto.pros,
          cons: dto.cons,
          body: dto.body,
          isVerifiedBuyer,
          status: ReviewStatus.PUBLISHED,
        },
        create: {
          productId: dto.productId,
          companyId,
          authorUserId: principal.userId,
          rating: dto.rating,
          title: dto.title,
          pros: dto.pros,
          cons: dto.cons,
          body: dto.body,
          isVerifiedBuyer,
          status: ReviewStatus.PUBLISHED,
        },
      });

      const agg = await tx.review.aggregate({
        where: { productId: dto.productId, status: ReviewStatus.PUBLISHED },
        _avg: { rating: true },
        _count: { id: true },
      });

      await tx.product.update({
        where: { id: dto.productId },
        data: {
          averageRating: Number((agg._avg.rating ?? 0).toFixed(2)),
          reviewCount: agg._count.id,
        },
      });

      return saved;
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'PRODUCT_REVIEW_SAVED',
      entityType: 'review',
      entityId: review.id,
      metadata: {
        companyId,
        productId: dto.productId,
        rating: dto.rating,
        isVerifiedBuyer,
      },
    });

    return {
      id: review.id,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      rating: review.rating,
      title: review.title,
      pros: review.pros,
      cons: review.cons,
      body: review.body,
      isVerifiedBuyer: review.isVerifiedBuyer,
      createdAt: review.createdAt.toISOString(),
    };
  }

  async listMyCompanyReviews(principal: AuthenticatedPrincipal): Promise<CustomerReviewItem[]> {
    const companyId = this.requireCompanyId(principal);

    const reviews = await this.prisma.review.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true, slug: true } },
      },
    });

    return reviews.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.product.name,
      productSlug: r.product.slug,
      rating: r.rating,
      title: r.title,
      pros: r.pros,
      cons: r.cons,
      body: r.body,
      isVerifiedBuyer: r.isVerifiedBuyer,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
