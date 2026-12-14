import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole as PrismaUserRole } from '@prisma/client';
import {
  AuthenticatedPrincipal,
  CompanyMemberSummary,
  CompanySummary,
  UserRole,
} from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AddCompanyMemberDto, CreateCompanyDto, UpdateCompanyDto } from './dto/companies.dto';

function toCompanySummary(company: {
  id: string;
  legalName: string;
  tradeName: string | null;
  gstin: string | null;
  pan: string | null;
  gstinVerified: boolean;
  industrySector: string;
  billingEmail: string | null;
  city: string;
  state: string;
  employeeCount: number | null;
  websiteUrl: string | null;
  isActive: boolean;
  createdAt: Date;
}): CompanySummary {
  return {
    id: company.id,
    legalName: company.legalName,
    tradeName: company.tradeName,
    gstin: company.gstin,
    pan: company.pan,
    gstinVerified: company.gstinVerified,
    industrySector: company.industrySector,
    billingEmail: company.billingEmail,
    city: company.city,
    state: company.state,
    employeeCount: company.employeeCount,
    websiteUrl: company.websiteUrl,
    isActive: company.isActive,
    createdAt: company.createdAt.toISOString(),
  };
}

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private isPlatformStaff(role: UserRole): boolean {
    return role === UserRole.PLATFORM_ADMIN || role === UserRole.PLATFORM_FINANCE;
  }

  assertCompanyReadAccess(principal: AuthenticatedPrincipal, companyId: string): void {
    if (this.isPlatformStaff(principal.role)) {
      return;
    }
    if (principal.companyId !== companyId) {
      throw new ForbiddenException('Cross-tenant company access is prohibited.');
    }
  }

  assertCompanyAdminAccess(principal: AuthenticatedPrincipal, companyId: string): void {
    if (principal.role === UserRole.PLATFORM_ADMIN) {
      return;
    }
    if (principal.companyId !== companyId || principal.role !== UserRole.CUSTOMER_ADMIN) {
      throw new ForbiddenException('Only a company administrator can modify this company.');
    }
  }

  async registerCompany(
    principal: AuthenticatedPrincipal,
    dto: CreateCompanyDto,
  ): Promise<CompanySummary> {
    if (this.isPlatformStaff(principal.role)) {
      throw new ConflictException('Platform staff cannot register a buyer company.');
    }
    if (principal.companyId) {
      throw new ConflictException('User already belongs to a manufacturing company.');
    }
    if (principal.vendorId) {
      throw new ConflictException('Vendor members cannot register a buyer company.');
    }

    const company = await this.prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({
        where: { firebaseUid: principal.firebaseUid },
      });

      const user =
        existingUser ??
        (await tx.user.create({
          data: {
            firebaseUid: principal.firebaseUid,
            email: principal.email.toLowerCase(),
            fullName: principal.fullName,
            role: PrismaUserRole.CUSTOMER_ADMIN,
            lastLoginAt: new Date(),
          },
        }));

      const createdCompany = await tx.company.create({
        data: {
          legalName: dto.legalName,
          tradeName: dto.tradeName,
          gstin: dto.gstin,
          pan: dto.pan,
          industrySector: dto.industrySector,
          billingEmail: dto.billingEmail ?? principal.email.toLowerCase(),
          city: dto.city,
          state: dto.state,
          employeeCount: dto.employeeCount,
          websiteUrl: dto.websiteUrl,
        },
      });

      await tx.companyMember.create({
        data: {
          companyId: createdCompany.id,
          userId: user.id,
          jobTitle: dto.jobTitle ?? 'Company Administrator',
          isPrimary: true,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { role: PrismaUserRole.CUSTOMER_ADMIN },
      });

      return createdCompany;
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'COMPANY_REGISTERED',
      entityType: 'company',
      entityId: company.id,
      metadata: { legalName: company.legalName, gstin: company.gstin },
    });

    return toCompanySummary(company);
  }

  async getMyCompany(principal: AuthenticatedPrincipal): Promise<CompanySummary> {
    if (!principal.companyId) {
      throw new NotFoundException('No manufacturing company linked to this account.');
    }
    return this.getCompanyById(principal, principal.companyId);
  }

  async getCompanyById(
    principal: AuthenticatedPrincipal,
    companyId: string,
  ): Promise<CompanySummary> {
    this.assertCompanyReadAccess(principal, companyId);

    const company = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    return toCompanySummary(company);
  }

  async updateCompany(
    principal: AuthenticatedPrincipal,
    companyId: string,
    dto: UpdateCompanyDto,
  ): Promise<CompanySummary> {
    this.assertCompanyAdminAccess(principal, companyId);

    const updated = await this.prisma.company.update({
      where: { id: companyId },
      data: {
        ...(dto.tradeName !== undefined ? { tradeName: dto.tradeName } : {}),
        ...(dto.billingEmail !== undefined ? { billingEmail: dto.billingEmail } : {}),
        ...(dto.industrySector !== undefined ? { industrySector: dto.industrySector } : {}),
        ...(dto.city !== undefined ? { city: dto.city } : {}),
        ...(dto.state !== undefined ? { state: dto.state } : {}),
        ...(dto.employeeCount !== undefined ? { employeeCount: dto.employeeCount } : {}),
        ...(dto.websiteUrl !== undefined ? { websiteUrl: dto.websiteUrl } : {}),
      },
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'COMPANY_UPDATED',
      entityType: 'company',
      entityId: companyId,
    });

    return toCompanySummary(updated);
  }

  async listMembers(
    principal: AuthenticatedPrincipal,
    companyId: string,
  ): Promise<CompanyMemberSummary[]> {
    this.assertCompanyReadAccess(principal, companyId);

    const members = await this.prisma.companyMember.findMany({
      where: { companyId },
      include: { user: true },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });

    return members.map((member) => ({
      id: member.id,
      companyId: member.companyId,
      userId: member.userId,
      email: member.user.email,
      fullName: member.user.fullName,
      role: member.user.role as unknown as UserRole,
      jobTitle: member.jobTitle,
      isPrimary: member.isPrimary,
      createdAt: member.createdAt.toISOString(),
    }));
  }

  async addMember(
    principal: AuthenticatedPrincipal,
    companyId: string,
    dto: AddCompanyMemberDto,
  ): Promise<CompanyMemberSummary> {
    this.assertCompanyAdminAccess(principal, companyId);

    const normalizedEmail = dto.email.toLowerCase();

    const member = await this.prisma.$transaction(async (tx) => {
      let targetUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
        include: {
          companyMemberships: true,
          vendorMemberships: true,
        },
      });

      if (targetUser) {
        if (targetUser.vendorMemberships.length > 0) {
          throw new ConflictException('User already belongs to a vendor organization.');
        }
        const belongsElsewhere = targetUser.companyMemberships.some(
          (m) => m.companyId !== companyId,
        );
        if (belongsElsewhere) {
          throw new ConflictException('User already belongs to another buyer company.');
        }
        if (targetUser.companyMemberships.some((m) => m.companyId === companyId)) {
          throw new ConflictException('User is already a member of this company.');
        }

        targetUser = await tx.user.update({
          where: { id: targetUser.id },
          data: { role: dto.role as unknown as PrismaUserRole },
          include: { companyMemberships: true, vendorMemberships: true },
        });
      } else {
        targetUser = await tx.user.create({
          data: {
            firebaseUid: `pending-invite:${randomUUID()}`,
            email: normalizedEmail,
            fullName: dto.fullName,
            role: dto.role as unknown as PrismaUserRole,
          },
          include: { companyMemberships: true, vendorMemberships: true },
        });
      }

      return tx.companyMember.create({
        data: {
          companyId,
          userId: targetUser.id,
          jobTitle: dto.jobTitle,
          isPrimary: false,
        },
        include: { user: true },
      });
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'COMPANY_MEMBER_ADDED',
      entityType: 'company_member',
      entityId: member.id,
      metadata: { companyId, invitedEmail: normalizedEmail, role: dto.role },
    });

    return {
      id: member.id,
      companyId: member.companyId,
      userId: member.userId,
      email: member.user.email,
      fullName: member.user.fullName,
      role: member.user.role as unknown as UserRole,
      jobTitle: member.jobTitle,
      isPrimary: member.isPrimary,
      createdAt: member.createdAt.toISOString(),
    };
  }

  async removeMember(
    principal: AuthenticatedPrincipal,
    companyId: string,
    memberId: string,
  ): Promise<{ removed: boolean }> {
    this.assertCompanyAdminAccess(principal, companyId);

    const member = await this.prisma.companyMember.findFirst({
      where: { id: memberId, companyId },
      include: { user: true },
    });

    if (!member) {
      throw new NotFoundException('Company member not found.');
    }

    if (member.user.role === PrismaUserRole.CUSTOMER_ADMIN) {
      const adminCount = await this.prisma.companyMember.count({
        where: {
          companyId,
          user: { role: PrismaUserRole.CUSTOMER_ADMIN },
        },
      });
      if (adminCount <= 1) {
        throw new BadRequestException('Cannot remove the sole remaining company administrator.');
      }
    }

    await this.prisma.companyMember.delete({ where: { id: member.id } });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'COMPANY_MEMBER_REMOVED',
      entityType: 'company_member',
      entityId: member.id,
      metadata: { companyId, removedUserId: member.userId },
    });

    return { removed: true };
  }
}
