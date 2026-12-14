import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { AuthenticatedPrincipal, TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CompaniesService } from './companies.service';

describe('CompaniesService (RBAC & Tenant Isolation)', () => {
  let service: CompaniesService;

  const mockPrisma = {
    $transaction: jest.fn(),
    company: { findUnique: jest.fn(), update: jest.fn() },
    companyMember: { findMany: jest.fn(), findFirst: jest.fn(), count: jest.fn(), delete: jest.fn() },
  };

  const mockAudit = {
    record: jest.fn(),
  };

  const buyerA: AuthenticatedPrincipal = {
    userId: 'user-a',
    firebaseUid: 'fb-a',
    email: 'admin@bharatforging.in',
    fullName: 'Buyer A',
    role: UserRole.CUSTOMER_ADMIN,
    tenantType: TenantType.CUSTOMER_COMPANY,
    companyId: '11111111-1111-4111-8111-111111111111',
    vendorId: null,
  };

  const buyerAMember: AuthenticatedPrincipal = {
    ...buyerA,
    userId: 'user-a-member',
    role: UserRole.CUSTOMER_MEMBER,
  };

  const platformAdmin: AuthenticatedPrincipal = {
    userId: 'platform-1',
    firebaseUid: 'fb-admin',
    email: 'admin@datainseek.in',
    fullName: 'Platform Admin',
    role: UserRole.PLATFORM_ADMIN,
    tenantType: TenantType.PLATFORM,
    companyId: null,
    vendorId: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CompaniesService(
      mockPrisma as unknown as PrismaService,
      mockAudit as unknown as AuditService,
    );
  });

  it('blocks cross-tenant company read access with ForbiddenException', async () => {
    await expect(
      service.getCompanyById(buyerA, '22222222-2222-4222-8222-222222222222'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows platform admin to read any company', async () => {
    mockPrisma.company.findUnique.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      legalName: 'Precision Auto Components Pvt. Ltd.',
      tradeName: null,
      gstin: null,
      pan: null,
      gstinVerified: false,
      industrySector: 'Auto Ancillary',
      billingEmail: 'accounts@precisionauto.in',
      city: 'Chennai',
      state: 'Tamil Nadu',
      employeeCount: 150,
      websiteUrl: null,
      isActive: true,
      createdAt: new Date(),
    });

    const result = await service.getCompanyById(
      platformAdmin,
      '22222222-2222-4222-8222-222222222222',
    );
    expect(result.legalName).toBe('Precision Auto Components Pvt. Ltd.');
  });

  it('blocks CUSTOMER_MEMBER from modifying their own company', async () => {
    await expect(
      service.updateCompany(buyerAMember, buyerA.companyId!, { city: 'Nashik' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('prevents users who already belong to a company from registering a second one', async () => {
    await expect(
      service.registerCompany(buyerA, {
        legalName: 'Another Co Pvt. Ltd.',
        industrySector: 'Steel',
        city: 'Pune',
        state: 'Maharashtra',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents removing the sole remaining company administrator', async () => {
    mockPrisma.companyMember.findFirst.mockResolvedValue({
      id: 'member-1',
      companyId: buyerA.companyId,
      userId: buyerA.userId,
      user: { role: PrismaUserRole.CUSTOMER_ADMIN },
    });
    mockPrisma.companyMember.count.mockResolvedValue(1);

    await expect(
      service.removeMember(buyerA, buyerA.companyId!, 'member-1'),
    ).rejects.toThrow(BadRequestException);
  });
});
