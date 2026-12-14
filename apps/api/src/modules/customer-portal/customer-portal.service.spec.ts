import { ForbiddenException } from '@nestjs/common';
import { AuthenticatedPrincipal, TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { CustomerPortalService } from './customer-portal.service';

describe('CustomerPortalService', () => {
  let service: CustomerPortalService;

  const mockPrisma = {
    company: { findUnique: jest.fn() },
    subscription: { findMany: jest.fn(), count: jest.fn(), aggregate: jest.fn() },
    demoRequest: { findMany: jest.fn(), count: jest.fn() },
    companyMember: { count: jest.fn() },
    notification: { count: jest.fn() },
  };

  const buyerWithCompany: AuthenticatedPrincipal = {
    userId: 'user-1',
    firebaseUid: 'fb-1',
    email: 'procurement@bharatforging.in',
    fullName: 'Sneha Deshmukh',
    role: UserRole.CUSTOMER_ADMIN,
    tenantType: TenantType.CUSTOMER_COMPANY,
    companyId: 'company-111',
    vendorId: null,
  };

  const buyerWithoutCompany: AuthenticatedPrincipal = {
    ...buyerWithCompany,
    companyId: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CustomerPortalService(mockPrisma as unknown as PrismaService);
  });

  it('rejects callers without companyId with ForbiddenException', async () => {
    await expect(service.getDashboard(buyerWithoutCompany)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('scopes subscription queries strictly to principal.companyId', async () => {
    mockPrisma.subscription.findMany.mockResolvedValue([]);
    mockPrisma.subscription.count.mockResolvedValue(0);

    const res = await service.listSubscriptions(buyerWithCompany, { page: 1, limit: 10 });
    expect(res.items).toEqual([]);
    expect(mockPrisma.subscription.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { companyId: 'company-111' },
      }),
    );
  });
});
