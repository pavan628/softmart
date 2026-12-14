import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApprovalStatus as PrismaApprovalStatus,
  ProductStatus as PrismaProductStatus,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import {
  ApprovalStatus,
  AuthenticatedPrincipal,
  DEFAULT_COMMISSION_RATE_BPS,
  PublicVendorCard,
  PublicVendorProfile,
  UserRole,
  VendorMemberSummary,
  VendorSummary,
} from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { mapProductCard } from '../products/products.service';
import { AddVendorMemberDto, RegisterVendorDto } from './dto/vendors.dto';

function toVendorSummary(vendor: {
  id: string;
  legalName: string;
  displayName: string;
  slug: string;
  gstin: string | null;
  supportEmail: string;
  websiteUrl: string;
  description: string | null;
  headquartersCity: string | null;
  headquartersState: string | null;
  defaultCommissionRateBps: number;
  approvalStatus: PrismaApprovalStatus;
  createdAt: Date;
}): VendorSummary {
  return {
    id: vendor.id,
    legalName: vendor.legalName,
    displayName: vendor.displayName,
    slug: vendor.slug,
    gstin: vendor.gstin,
    supportEmail: vendor.supportEmail,
    websiteUrl: vendor.websiteUrl,
    description: vendor.description,
    headquartersCity: vendor.headquartersCity,
    headquartersState: vendor.headquartersState,
    defaultCommissionRateBps: vendor.defaultCommissionRateBps,
    approvalStatus: vendor.approvalStatus as unknown as ApprovalStatus,
    createdAt: vendor.createdAt.toISOString(),
  };
}

@Injectable()
export class VendorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private isPlatformStaff(role: UserRole): boolean {
    return role === UserRole.PLATFORM_ADMIN || role === UserRole.PLATFORM_FINANCE;
  }

  assertVendorReadAccess(principal: AuthenticatedPrincipal, vendorId: string): void {
    if (this.isPlatformStaff(principal.role)) {
      return;
    }
    if (principal.vendorId !== vendorId) {
      throw new ForbiddenException('Cross-tenant vendor access is prohibited.');
    }
  }

  assertVendorAdminAccess(principal: AuthenticatedPrincipal, vendorId: string): void {
    if (principal.role === UserRole.PLATFORM_ADMIN) {
      return;
    }
    if (principal.vendorId !== vendorId || principal.role !== UserRole.VENDOR_ADMIN) {
      throw new ForbiddenException('Only a vendor administrator can manage this vendor.');
    }
  }

  async registerVendor(
    principal: AuthenticatedPrincipal,
    dto: RegisterVendorDto,
  ): Promise<VendorSummary> {
    if (this.isPlatformStaff(principal.role)) {
      throw new ConflictException('Platform staff cannot register a vendor workspace.');
    }
    if (principal.vendorId) {
      throw new ConflictException('User already belongs to a vendor organization.');
    }
    if (principal.companyId) {
      throw new ConflictException('Buyer company members cannot register a vendor organization.');
    }

    const existingSlug = await this.prisma.vendor.findUnique({
      where: { slug: dto.slug },
    });
    if (existingSlug) {
      throw new ConflictException(`Vendor slug "${dto.slug}" is already taken.`);
    }

    const vendor = await this.prisma.$transaction(async (tx) => {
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
            role: PrismaUserRole.VENDOR_ADMIN,
            lastLoginAt: new Date(),
          },
        }));

      const createdVendor = await tx.vendor.create({
        data: {
          legalName: dto.legalName,
          displayName: dto.displayName,
          slug: dto.slug,
          gstin: dto.gstin,
          supportEmail: dto.supportEmail.toLowerCase(),
          websiteUrl: dto.websiteUrl,
          description: dto.description,
          headquartersCity: dto.headquartersCity,
          headquartersState: dto.headquartersState,
          defaultCommissionRateBps: DEFAULT_COMMISSION_RATE_BPS,
          approvalStatus: PrismaApprovalStatus.PENDING,
        },
      });

      await tx.vendorMember.create({
        data: {
          vendorId: createdVendor.id,
          userId: user.id,
          jobTitle: dto.jobTitle ?? 'Vendor Administrator',
          isPrimary: true,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { role: PrismaUserRole.VENDOR_ADMIN },
      });

      return createdVendor;
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'VENDOR_REGISTERED',
      entityType: 'vendor',
      entityId: vendor.id,
      metadata: { slug: vendor.slug, displayName: vendor.displayName },
    });

    return toVendorSummary(vendor);
  }

  async listPublicVendors(): Promise<PublicVendorCard[]> {
    const vendors = await this.prisma.vendor.findMany({
      where: { approvalStatus: PrismaApprovalStatus.APPROVED },
      orderBy: { displayName: 'asc' },
    });

    return vendors.map((v) => ({
      id: v.id,
      displayName: v.displayName,
      slug: v.slug,
      description: v.description,
      websiteUrl: v.websiteUrl,
      headquartersCity: v.headquartersCity,
      headquartersState: v.headquartersState,
    }));
  }

  async getPublicVendorBySlug(slug: string): Promise<PublicVendorProfile> {
    const vendor = await this.prisma.vendor.findFirst({
      where: { slug, approvalStatus: PrismaApprovalStatus.APPROVED },
      include: {
        products: {
          where: { status: PrismaProductStatus.PUBLISHED },
          orderBy: { averageRating: 'desc' },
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
        },
      },
    });

    if (!vendor) {
      throw new NotFoundException(`Approved vendor "${slug}" not found.`);
    }

    return {
      id: vendor.id,
      legalName: vendor.legalName,
      displayName: vendor.displayName,
      slug: vendor.slug,
      description: vendor.description,
      supportEmail: vendor.supportEmail,
      websiteUrl: vendor.websiteUrl,
      headquartersCity: vendor.headquartersCity,
      headquartersState: vendor.headquartersState,
      products: vendor.products.map(mapProductCard),
    };
  }

  async getMyVendor(principal: AuthenticatedPrincipal): Promise<VendorSummary> {
    if (!principal.vendorId) {
      throw new NotFoundException('No vendor workspace linked to this account.');
    }

    const vendor = await this.prisma.vendor.findUnique({
      where: { id: principal.vendorId },
    });
    if (!vendor) {
      throw new NotFoundException('Vendor not found.');
    }

    return toVendorSummary(vendor);
  }

  async listMembers(
    principal: AuthenticatedPrincipal,
    vendorId: string,
  ): Promise<VendorMemberSummary[]> {
    this.assertVendorReadAccess(principal, vendorId);

    const members = await this.prisma.vendorMember.findMany({
      where: { vendorId },
      include: { user: true },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });

    return members.map((member) => ({
      id: member.id,
      vendorId: member.vendorId,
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
    vendorId: string,
    dto: AddVendorMemberDto,
  ): Promise<VendorMemberSummary> {
    this.assertVendorAdminAccess(principal, vendorId);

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
        if (targetUser.companyMemberships.length > 0) {
          throw new ConflictException('User already belongs to a buyer company.');
        }
        if (targetUser.vendorMemberships.some((m) => m.vendorId !== vendorId)) {
          throw new ConflictException('User already belongs to another vendor.');
        }
        if (targetUser.vendorMemberships.some((m) => m.vendorId === vendorId)) {
          throw new ConflictException('User is already a member of this vendor.');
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

      return tx.vendorMember.create({
        data: {
          vendorId,
          userId: targetUser.id,
          jobTitle: dto.jobTitle,
          isPrimary: false,
        },
        include: { user: true },
      });
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'VENDOR_MEMBER_ADDED',
      entityType: 'vendor_member',
      entityId: member.id,
      metadata: { vendorId, invitedEmail: normalizedEmail, role: dto.role },
    });

    return {
      id: member.id,
      vendorId: member.vendorId,
      userId: member.userId,
      email: member.user.email,
      fullName: member.user.fullName,
      role: member.user.role as unknown as UserRole,
      jobTitle: member.jobTitle,
      isPrimary: member.isPrimary,
      createdAt: member.createdAt.toISOString(),
    };
  }
}
