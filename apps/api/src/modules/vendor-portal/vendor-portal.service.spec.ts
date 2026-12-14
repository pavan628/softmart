import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { DeploymentModel, ProductStatus } from '@prisma/client';
import { AuthenticatedPrincipal, TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { VendorPortalService } from './vendor-portal.service';

describe('VendorPortalService (RBAC & Vendor Tenant Isolation)', () => {
  let service: VendorPortalService;

  const mockPrisma = {
    vendor: { findUnique: jest.fn() },
    category: { findFirst: jest.fn() },
    product: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    subscriptionPlan: { count: jest.fn() },
    demoRequest: { findUnique: jest.fn(), update: jest.fn(), count: jest.fn() },
  };

  const mockAudit = { record: jest.fn() };

  const vendorA: AuthenticatedPrincipal = {
    userId: 'user-va',
    firebaseUid: 'fb-va',
    email: 'founder@yantraerp.in',
    fullName: 'Rohan Nair',
    role: UserRole.VENDOR_ADMIN,
    tenantType: TenantType.VENDOR,
    companyId: null,
    vendorId: 'vendor-aaa',
  };

  const unlinkedUser: AuthenticatedPrincipal = {
    ...vendorA,
    vendorId: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new VendorPortalService(
      mockPrisma as unknown as PrismaService,
      mockAudit as unknown as AuditService,
    );
  });

  it('rejects callers without vendorId with ForbiddenException', async () => {
    await expect(service.getDashboard(unlinkedUser)).rejects.toThrow(ForbiddenException);
  });

  it('blocks updating another vendor product with ForbiddenException', async () => {
    mockPrisma.product.findUnique.mockResolvedValue({
      id: 'prod-1',
      vendorId: 'vendor-bbb',
      status: ProductStatus.DRAFT,
    });

    await expect(
      service.updateProduct(vendorA, 'prod-1', { name: 'Hijacked' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('requires at least one active INR plan before submitting product for review', async () => {
    mockPrisma.product.findUnique.mockResolvedValue({
      id: 'prod-1',
      vendorId: 'vendor-aaa',
      status: ProductStatus.DRAFT,
    });
    mockPrisma.subscriptionPlan.count.mockResolvedValue(0);

    await expect(service.submitProductForReview(vendorA, 'prod-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('blocks updating another vendor lead with ForbiddenException', async () => {
    mockPrisma.demoRequest.findUnique.mockResolvedValue({
      id: 'lead-1',
      vendorId: 'vendor-bbb',
    });

    await expect(
      service.updateLead(vendorA, 'lead-1', { status: 'SCHEDULED' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects duplicate product slug with ConflictException', async () => {
    mockPrisma.product.findUnique.mockResolvedValue({ id: 'existing' });
    mockPrisma.category.findFirst.mockResolvedValue({ id: 'cat-1' });

    await expect(
      service.createProduct(vendorA, {
        categoryId: 'cat-1',
        name: 'Yantra ERP',
        slug: 'yantra-shopfloor-erp',
        tagline: 'Tagline',
        description: 'Desc',
        deploymentModel: DeploymentModel.CLOUD,
        targetSegment: 'MSME',
        gstCompliant: true,
        vendorCheckoutUrl: 'https://yantraerp.in/checkout',
      }),
    ).rejects.toThrow(ConflictException);
  });
});
