import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ApprovalStatus,
  BillingCycle as PrismaBillingCycle,
  DeploymentModel as PrismaDeploymentModel,
  Prisma,
  ProductStatus as PrismaProductStatus,
  ReviewStatus,
} from '@prisma/client';
import {
  BillingCycle,
  DeploymentModel,
  ProductCardItem,
  ProductCatalogueResponse,
  ProductDetailItem,
  ProductStatus,
} from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { ListProductsQueryDto } from './dto/products-query.dto';

type ProductCardQueryRecord = Prisma.ProductGetPayload<{
  include: {
    category: { select: { id: true; name: true; slug: true } };
    vendor: {
      select: {
        id: true;
        displayName: true;
        slug: true;
        headquartersCity: true;
        headquartersState: true;
      };
    };
    plans: {
      where: { isActive: true };
      orderBy: { priceInr: 'asc' };
      take: 1;
    };
    features: {
      where: { isHighlight: true };
      orderBy: { displayOrder: 'asc' };
      take: 3;
    };
  };
}>;

export function mapProductCard(product: ProductCardQueryRecord): ProductCardItem {
  const lowestPlan = product.plans[0];
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    tagline: product.tagline,
    deploymentModel: product.deploymentModel as unknown as DeploymentModel,
    targetSegment: product.targetSegment,
    gstCompliant: product.gstCompliant,
    status: product.status as unknown as ProductStatus,
    averageRating: Number(product.averageRating),
    reviewCount: product.reviewCount,
    startingPriceInr: lowestPlan ? Number(lowestPlan.priceInr) : null,
    startingBillingCycle: lowestPlan
      ? (lowestPlan.billingCycle as unknown as BillingCycle)
      : null,
    category: product.category,
    vendor: product.vendor,
    highlights: product.features.map((f) => f.title),
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublicProducts(query: ListProductsQueryDto): Promise<ProductCatalogueResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      status: PrismaProductStatus.PUBLISHED,
      vendor: {
        approvalStatus: ApprovalStatus.APPROVED,
        ...(query.vendorSlug ? { slug: query.vendorSlug } : {}),
      },
      ...(query.categorySlug ? { category: { slug: query.categorySlug } } : {}),
      ...(query.deploymentModel
        ? { deploymentModel: query.deploymentModel as unknown as PrismaDeploymentModel }
        : {}),
      ...(query.gstCompliant !== undefined ? { gstCompliant: query.gstCompliant } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { tagline: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const sortBy = query.sortBy ?? 'averageRating';
    const sortOrder = query.sortOrder ?? 'desc';

    const [products, totalItems] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          vendor: {
            select: {
              id: true,
              displayName: true,
              slug: true,
              headquartersCity: true,
              headquartersState: true,
            },
          },
          plans: {
            where: { isActive: true },
            orderBy: { priceInr: 'asc' },
            take: 1,
          },
          features: {
            where: { isHighlight: true },
            orderBy: { displayOrder: 'asc' },
            take: 3,
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: products.map(mapProductCard),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async getPublicProductBySlug(slug: string): Promise<ProductDetailItem> {
    const product = await this.prisma.product.findFirst({
      where: {
        slug,
        status: PrismaProductStatus.PUBLISHED,
        vendor: { approvalStatus: ApprovalStatus.APPROVED },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        vendor: {
          select: {
            id: true,
            displayName: true,
            slug: true,
            headquartersCity: true,
            headquartersState: true,
          },
        },
        features: { orderBy: { displayOrder: 'asc' } },
        plans: {
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
        },
        reviews: {
          where: { status: ReviewStatus.PUBLISHED },
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            company: { select: { legalName: true } },
            author: { select: { fullName: true } },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Published product "${slug}" not found.`);
    }

    const sortedPlans = [...product.plans].sort(
      (a, b) => Number(a.priceInr) - Number(b.priceInr),
    );
    const lowestPlan = sortedPlans[0];

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      tagline: product.tagline,
      description: product.description,
      deploymentModel: product.deploymentModel as unknown as DeploymentModel,
      targetSegment: product.targetSegment,
      gstCompliant: product.gstCompliant,
      status: product.status as unknown as ProductStatus,
      vendorCheckoutUrl: product.vendorCheckoutUrl,
      demoVideoUrl: product.demoVideoUrl,
      averageRating: Number(product.averageRating),
      reviewCount: product.reviewCount,
      startingPriceInr: lowestPlan ? Number(lowestPlan.priceInr) : null,
      startingBillingCycle: lowestPlan
        ? (lowestPlan.billingCycle as unknown as BillingCycle)
        : null,
      category: product.category,
      vendor: product.vendor,
      highlights: product.features.filter((f) => f.isHighlight).slice(0, 3).map((f) => f.title),
      features: product.features.map((f) => ({
        id: f.id,
        title: f.title,
        description: f.description,
        categoryTag: f.categoryTag,
        isHighlight: f.isHighlight,
        displayOrder: f.displayOrder,
      })),
      plans: product.plans.map((p) => ({
        id: p.id,
        name: p.name,
        code: p.code,
        billingCycle: p.billingCycle as unknown as BillingCycle,
        priceInr: Number(p.priceInr),
        currency: p.currency,
        minSeats: p.minSeats,
        maxSeats: p.maxSeats,
        trialDays: p.trialDays,
        featuresSummary: Array.isArray(p.featuresSummary)
          ? p.featuresSummary.map((item) => String(item))
          : [],
        displayOrder: p.displayOrder,
      })),
      reviews: product.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        pros: r.pros,
        cons: r.cons,
        body: r.body,
        isVerifiedBuyer: r.isVerifiedBuyer,
        companyName: r.company.legalName,
        authorName: r.author.fullName,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async compareProducts(slugs: string[]): Promise<ProductDetailItem[]> {
    const uniqueSlugs = Array.from(
      new Set(slugs.map((s) => s.trim()).filter((s) => s.length > 0)),
    );

    if (uniqueSlugs.length === 0) {
      return [];
    }

    if (uniqueSlugs.length > 4) {
      throw new BadRequestException('You can compare at most 4 products at a time.');
    }

    const details = await Promise.all(
      uniqueSlugs.map((slug) => this.getPublicProductBySlug(slug)),
    );
    return details;
  }
}
