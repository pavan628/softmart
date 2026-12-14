import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AuthSessionResponse,
  AuthenticatedPrincipal,
  DevAuthPersona,
  TenantType,
  UserRole,
} from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncAuthDto } from './dto/sync-auth.dto';
import { DEV_AUTH_PERSONAS, FirebaseAdminService } from './firebase-admin.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly firebaseAdmin: FirebaseAdminService,
    private readonly auditService: AuditService,
  ) {}

  getSession(principal: AuthenticatedPrincipal): AuthSessionResponse {
    const isPlatform =
      principal.role === UserRole.PLATFORM_ADMIN ||
      principal.role === UserRole.PLATFORM_FINANCE;
    const onboardingRequired =
      !isPlatform && principal.companyId === null && principal.vendorId === null;

    return {
      authenticated: true,
      principal,
      onboardingRequired,
    };
  }

  async syncAuthenticatedUser(
    principal: AuthenticatedPrincipal,
    dto: SyncAuthDto,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<AuthSessionResponse> {
    const existingByUid = await this.prisma.user.findUnique({
      where: { firebaseUid: principal.firebaseUid },
      include: {
        companyMemberships: { take: 1 },
        vendorMemberships: { take: 1 },
      },
    });

    let user = existingByUid;

    if (!user) {
      const invitedByEmail = await this.prisma.user.findUnique({
        where: { email: principal.email.toLowerCase() },
        include: {
          companyMemberships: { take: 1 },
          vendorMemberships: { take: 1 },
        },
      });

      if (invitedByEmail && invitedByEmail.firebaseUid.startsWith('pending-invite:')) {
        user = await this.prisma.user.update({
          where: { id: invitedByEmail.id },
          data: {
            firebaseUid: principal.firebaseUid,
            fullName: dto.fullName ?? invitedByEmail.fullName,
            phone: dto.phone ?? invitedByEmail.phone,
            lastLoginAt: new Date(),
          },
          include: {
            companyMemberships: { take: 1 },
            vendorMemberships: { take: 1 },
          },
        });
      } else {
        user = await this.prisma.user.create({
          data: {
            firebaseUid: principal.firebaseUid,
            email: principal.email.toLowerCase(),
            fullName: dto.fullName ?? principal.fullName,
            phone: dto.phone,
            role: UserRole.CUSTOMER_MEMBER,
            lastLoginAt: new Date(),
          },
          include: {
            companyMemberships: { take: 1 },
            vendorMemberships: { take: 1 },
          },
        });
      }
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          fullName: dto.fullName ?? user.fullName,
          phone: dto.phone ?? user.phone,
          lastLoginAt: new Date(),
        },
        include: {
          companyMemberships: { take: 1 },
          vendorMemberships: { take: 1 },
        },
      });
    }

    await this.auditService.record({
      actorUserId: user.id,
      action: 'AUTH_SYNC',
      entityType: 'user',
      entityId: user.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    const role = user.role as UserRole;
    const companyId = user.companyMemberships[0]?.companyId ?? null;
    const vendorId = user.vendorMemberships[0]?.vendorId ?? null;

    let tenantType = TenantType.CUSTOMER_COMPANY;
    if (role === UserRole.PLATFORM_ADMIN || role === UserRole.PLATFORM_FINANCE) {
      tenantType = TenantType.PLATFORM;
    } else if (role === UserRole.VENDOR_ADMIN || role === UserRole.VENDOR_MEMBER) {
      tenantType = TenantType.VENDOR;
    }

    return this.getSession({
      userId: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      fullName: user.fullName,
      role,
      tenantType,
      companyId,
      vendorId,
    });
  }

  getDevPersonas(): DevAuthPersona[] {
    if (!this.firebaseAdmin.isDevMockEnabled()) {
      throw new NotFoundException('Development auth personas are disabled.');
    }
    return DEV_AUTH_PERSONAS;
  }
}
