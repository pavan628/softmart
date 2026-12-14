import { ConflictException, ForbiddenException } from '@nestjs/common';
import { AuthenticatedPrincipal, TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { VendorsService } from './vendors.service';

describe('VendorsService (RBAC & Tenant Isolation)', () => {
  let service: VendorsService;

  const mockPrisma = {
    $transaction: jest.fn(),
    vendor: { findUnique: jest.fn() },
    vendorMember: { findMany: jest.fn() },
  };

  const mockAudit = {
    record: jest.fn(),
  };

  const vendorA: AuthenticatedPrincipal = {
    userId: 'vendor-user-1',
    firebaseUid: 'fb-v1',
    email: 'founder@yantraerp.in',
    fullName: 'Rohan Nair',
    role: UserRole.VENDOR_ADMIN,
    tenantType: TenantType.VENDOR,
    companyId: null,
    vendorId: '33333333-3333-4333-8333-333333333333',
  };

  const onboardingUser: AuthenticatedPrincipal = {
    userId: 'new-user-1',
    firebaseUid: 'fb-new',
    email: 'cto@newmfg.in',
    fullName: 'New Vendor',
    role: UserRole.CUSTOMER_MEMBER,
    tenantType: TenantType.CUSTOMER_COMPANY,
    companyId: null,
    vendorId: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new VendorsService(
      mockPrisma as unknown as PrismaService,
      mockAudit as unknown as AuditService,
    );
  });

  it('blocks cross-vendor member list access with ForbiddenException', async () => {
    await expect(
      service.listMembers(vendorA, '44444444-4444-4444-8444-444444444444'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects duplicate vendor slugs with ConflictException', async () => {
    mockPrisma.vendor.findUnique.mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.registerVendor(onboardingUser, {
        legalName: 'YantraERP Solutions Pvt. Ltd.',
        displayName: 'YantraERP',
        slug: 'yantra-erp-solutions',
        supportEmail: 'support@yantraerp.in',
        websiteUrl: 'https://yantraerp.example.in',
      }),
    ).rejects.toThrow(ConflictException);
  });
});
