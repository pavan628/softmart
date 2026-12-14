import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedPrincipal, NotificationsListResponse } from '@softmart/contracts';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async notifyUser(input: {
    userId: string;
    title: string;
    body: string;
    category: string;
    actionUrl?: string;
    metadata?: Prisma.InputJsonValue;
  }): Promise<void> {
    try {
      await this.prisma.notification.create({
        data: {
          userId: input.userId,
          title: input.title,
          body: input.body,
          category: input.category,
          actionUrl: input.actionUrl,
          metadata: input.metadata,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Notification write skipped (${input.category}): ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }
  }

  async listMyNotifications(
    principal: AuthenticatedPrincipal,
    query: PaginationQueryDto,
  ): Promise<NotificationsListResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = { userId: principal.userId };

    const [items, totalItems, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId: principal.userId, isRead: false } }),
    ]);

    return {
      items: items.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        category: n.category,
        isRead: n.isRead,
        actionUrl: n.actionUrl,
        readAt: n.readAt ? n.readAt.toISOString() : null,
        createdAt: n.createdAt.toISOString(),
      })),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
      unreadCount,
    };
  }

  async markAsRead(
    principal: AuthenticatedPrincipal,
    notificationId: string,
  ): Promise<{ id: string; isRead: boolean }> {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!notification) {
      throw new NotFoundException('Notification not found.');
    }
    if (notification.userId !== principal.userId) {
      throw new ForbiddenException('Cannot modify another user’s notification.');
    }

    const updated = await this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: notification.readAt ?? new Date() },
    });

    return { id: updated.id, isRead: updated.isRead };
  }

  async markAllRead(principal: AuthenticatedPrincipal): Promise<{ updatedCount: number }> {
    const res = await this.prisma.notification.updateMany({
      where: { userId: principal.userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { updatedCount: res.count };
  }
}
