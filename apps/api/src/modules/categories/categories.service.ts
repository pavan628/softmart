import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ProductStatus } from '@prisma/client';
import { CategorySummary } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories(): Promise<CategorySummary[]> {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
      include: {
        _count: {
          select: {
            products: {
              where: {
                status: ProductStatus.PUBLISHED,
                vendor: { approvalStatus: ApprovalStatus.APPROVED },
              },
            },
          },
        },
      },
    });

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      displayOrder: cat.displayOrder,
      productCount: cat._count.products,
    }));
  }

  async getCategoryBySlug(slug: string): Promise<CategorySummary> {
    const category = await this.prisma.category.findFirst({
      where: { slug, isActive: true },
      include: {
        _count: {
          select: {
            products: {
              where: {
                status: ProductStatus.PUBLISHED,
                vendor: { approvalStatus: ApprovalStatus.APPROVED },
              },
            },
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category "${slug}" not found.`);
    }

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      displayOrder: category.displayOrder,
      productCount: category._count.products,
    };
  }
}
