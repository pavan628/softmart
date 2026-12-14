import { Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedPrincipal, NotificationsListResponse } from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List notifications for authenticated user' })
  async listMyNotifications(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Query() query: PaginationQueryDto,
  ): Promise<NotificationsListResponse> {
    return this.notificationsService.listMyNotifications(principal, query);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  async markAsRead(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ id: string; isRead: boolean }> {
    return this.notificationsService.markAsRead(principal, id);
  }

  @Post('read-all')
  @ApiOperation({ summary: 'Mark all unread notifications as read' })
  async markAllRead(
    @CurrentUser() principal: AuthenticatedPrincipal,
  ): Promise<{ updatedCount: number }> {
    return this.notificationsService.markAllRead(principal);
  }
}
