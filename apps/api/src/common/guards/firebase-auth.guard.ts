import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { FirebaseAdminService } from '../../modules/auth/firebase-admin.service';
import { RequestWithPrincipal } from '../decorators/current-user.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly firebaseAdmin: FirebaseAdminService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithPrincipal>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or malformed Authorization Bearer token.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Bearer token cannot be empty.');
    }

    const decoded = await this.firebaseAdmin.verifyIdToken(token);

    let dbUser: {
      id: string;
      email: string;
      fullName: string;
      role: string;
      isActive: boolean;
      companyMemberships: Array<{ companyId: string }>;
      vendorMemberships: Array<{ vendorId: string }>;
    } | null = null;

    try {
      dbUser = await this.prisma.user.findUnique({
        where: { firebaseUid: decoded.uid },
        include: {
          companyMemberships: { take: 1 },
          vendorMemberships: { take: 1 },
        },
      });
    } catch (error) {
      if (!(this.firebaseAdmin.isDevMockEnabled() && decoded.devFallbackRole)) {
        throw error;
      }
    }

    if (dbUser && !dbUser.isActive) {
      throw new UnauthorizedException('User account is deactivated.');
    }

    const role =
      (dbUser?.role as UserRole | undefined) ??
      decoded.devFallbackRole ??
      UserRole.CUSTOMER_MEMBER;
    const companyId = dbUser?.companyMemberships[0]?.companyId ?? null;
    const vendorId = dbUser?.vendorMemberships[0]?.vendorId ?? null;

    let tenantType = decoded.devFallbackTenantType ?? TenantType.CUSTOMER_COMPANY;
    if (role === UserRole.PLATFORM_ADMIN || role === UserRole.PLATFORM_FINANCE) {
      tenantType = TenantType.PLATFORM;
    } else if (role === UserRole.VENDOR_ADMIN || role === UserRole.VENDOR_MEMBER) {
      tenantType = TenantType.VENDOR;
    }

    request.principal = {
      userId: dbUser?.id ?? decoded.uid,
      firebaseUid: decoded.uid,
      email: dbUser?.email ?? decoded.email,
      fullName: dbUser?.fullName ?? decoded.name ?? decoded.email,
      role,
      tenantType,
      companyId,
      vendorId,
    };

    return true;
  }
}
