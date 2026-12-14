import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuthenticatedPrincipal, TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  let service: ReviewsService;

  const mockPrisma = {
    product: { findFirst: jest.fn(), update: jest.fn() },
    subscription: { findFirst: jest.fn() },
    $transaction: jest.fn(),
  };

  const mockAudit = { record: jest.fn() };

  const buyer: AuthenticatedPrincipal = {
    userId: 'user-1',
    firebaseUid: 'fb-1',
    email: 'procurement@bharatforging.in',
    fullName: 'Sneha Deshmukh',
    role: UserRole.CUSTOMER_ADMIN,
    tenantType: TenantType.CUSTOMER_COMPANY,
    companyId: 'company-111',
    vendorId: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ReviewsService(
      mockPrisma as unknown as PrismaService,
      mockAudit as unknown as AuditService,
    );
  });

  it('blocks users without companyId from submitting reviews', async () => {
    await expect(
      service.upsertReview(
        { ...buyer, companyId: null },
        {
          productId: 'prod-1',
          rating: 5,
          title: 'Great ERP',
          body: 'Works cleanly.',
        },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when reviewing unpublished product', async () => {
    mockPrisma.product.findFirst.mockResolvedValue(null);

    await expect(
      service.upsertReview(buyer, {
        productId: 'prod-1',
        rating: 5,
        title: 'Great ERP',
        body: 'Works cleanly.',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
