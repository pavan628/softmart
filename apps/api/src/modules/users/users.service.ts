import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserRole as PrismaUserRole } from '@prisma/client';
import { PaginationMeta, UserRole, UserSummary } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ListUsersQueryDto, UpdateProfileDto } from './dto/users.dto';

function toUserSummary(user: {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: PrismaUserRole;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}): UserSummary {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role as unknown as UserRole,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getById(userId: string): Promise<UserSummary> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User profile not found. Call POST /api/v1/auth/sync first.');
    }
    return toUserSummary(user);
  }

  async updateOwnProfile(userId: string, dto: UpdateProfileDto): Promise<UserSummary> {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      },
    });

    await this.auditService.record({
      actorUserId: userId,
      action: 'USER_PROFILE_UPDATED',
      entityType: 'user',
      entityId: userId,
    });

    return toUserSummary(updated);
  }

  async listUsers(
    query: ListUsersQueryDto,
  ): Promise<{ items: UserSummary[]; meta: PaginationMeta }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role as unknown as PrismaUserRole } : {}),
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search, mode: 'insensitive' } },
              { fullName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const allowedSortFields = new Set(['createdAt', 'fullName', 'email', 'role']);
    const sortBy = query.sortBy && allowedSortFields.has(query.sortBy) ? query.sortBy : 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';

    const [users, totalItems] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: users.map(toUserSummary),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }
}
