import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuthenticatedPrincipal, TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { DemoRequestsService } from './demo-requests.service';

describe('DemoRequestsService', () => {
  let service: DemoRequestsService;

  const mockPrisma = {
    product: { findFirst: jest.fn() },
    demoRequest: { create: jest.fn(), findMany: jest.fn() },
  };

  const mockAudit = { record: jest.fn() };

  const buyerWithCompany: AuthenticatedPrincipal = {
    userId: 'user-1',
    firebaseUid: 'fb-1',
    email: 'buyer@bharatforging.in',
    fullName: 'Sneha Deshmukh',
    role: UserRole.CUSTOMER_ADMIN,
    tenantType: TenantType.CUSTOMER_COMPANY,
    companyId: 'comp-1',
    vendorId: null,
  };

  const userWithoutCompany: AuthenticatedPrincipal = {
    ...buyerWithCompany,
    companyId: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new DemoRequestsService(
      mockPrisma as unknown as PrismaService,
      mockAudit as unknown as AuditService,
    );
  });

  it('requires buyer company registration before submitting a demo request', async () => {
    await expect(
      service.createDemoRequest(userWithoutCompany, {
        productId: '11111111-1111-4111-8111-111111111111',
        contactName: 'Sneha',
        contactEmail: 'sneha@bharatforging.in',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException if target product is not published/approved', async () => {
    mockPrisma.product.findFirst.mockResolvedValue(null);

    await expect(
      service.createDemoRequest(buyerWithCompany, {
        productId: '11111111-1111-4111-8111-111111111111',
        contactName: 'Sneha',
        contactEmail: 'sneha@bharatforging.in',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('creates demo request and writes audit log for onboarded buyer company', async () => {
    mockPrisma.product.findFirst.mockResolvedValue({
      id: 'prod-1',
      name: 'Yantra ShopFloor ERP',
      slug: 'yantra-shopfloor-erp',
      vendorId: 'vend-1',
      vendor: { id: 'vend-1', displayName: 'YantraERP' },
    });
    mockPrisma.demoRequest.create.mockResolvedValue({
      id: 'demo-1',
      productId: 'prod-1',
      vendorId: 'vend-1',
      contactName: 'Sneha',
      contactEmail: 'sneha@bharatforging.in',
      contactPhone: null,
      plantCount: 2,
      preferredSlot: '3 PM IST',
      requirements: 'BOM + GST',
      status: 'REQUESTED',
      createdAt: new Date(),
    });

    const result = await service.createDemoRequest(buyerWithCompany, {
      productId: 'prod-1',
      contactName: 'Sneha',
      contactEmail: 'sneha@bharatforging.in',
      plantCount: 2,
      preferredSlot: '3 PM IST',
      requirements: 'BOM + GST',
    });

    expect(result.id).toBe('demo-1');
    expect(result.vendorName).toBe('YantraERP');
    expect(mockAudit.record).toHaveBeenCalledTimes(1);
  });
});
