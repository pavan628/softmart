import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ProductStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;

  const mockPrisma = {
    product: {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProductsService(mockPrisma as unknown as PrismaService);
  });

  it('filters catalogue queries to PUBLISHED products from APPROVED vendors', async () => {
    mockPrisma.product.findMany.mockResolvedValue([]);
    mockPrisma.product.count.mockResolvedValue(0);

    const res = await service.listPublicProducts({
      categorySlug: 'manufacturing-erp',
      gstCompliant: true,
      page: 1,
      limit: 10,
    });

    expect(res.items).toEqual([]);
    expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: ProductStatus.PUBLISHED,
          vendor: expect.objectContaining({ approvalStatus: ApprovalStatus.APPROVED }),
          gstCompliant: true,
        }),
      }),
    );
  });

  it('rejects comparing more than 4 products', async () => {
    await expect(service.compareProducts(['a', 'b', 'c', 'd', 'e'])).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when product slug does not exist', async () => {
    mockPrisma.product.findFirst.mockResolvedValue(null);

    await expect(service.getPublicProductBySlug('unknown-erp')).rejects.toThrow(
      NotFoundException,
    );
  });
});
