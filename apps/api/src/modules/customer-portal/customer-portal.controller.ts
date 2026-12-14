import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedPrincipal,
  CustomerDashboardSummary,
  CustomerDemoItem,
  CustomerSubscriptionsResponse,
  PaginationMeta,
  UserRole,
} from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { CustomerPortalService } from './customer-portal.service';

@ApiTags('Customer Portal')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER_ADMIN, UserRole.CUSTOMER_MEMBER)
@Controller('customer-portal')
export class CustomerPortalController {
  constructor(private readonly customerPortalService: CustomerPortalService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get buyer company dashboard KPI summary' })
  async getDashboard(
    @CurrentUser() principal: AuthenticatedPrincipal,
  ): Promise<CustomerDashboardSummary> {
    return this.customerPortalService.getDashboard(principal);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'List active and historical company SaaS subscriptions' })
  async listSubscriptions(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Query() query: PaginationQueryDto,
  ): Promise<CustomerSubscriptionsResponse> {
    return this.customerPortalService.listSubscriptions(principal, query);
  }

  @Get('demos')
  @ApiOperation({ summary: 'List demo requests submitted by this buyer company' })
  async listDemos(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Query() query: PaginationQueryDto,
  ): Promise<{ items: CustomerDemoItem[]; meta: PaginationMeta }> {
    return this.customerPortalService.listDemos(principal, query);
  }
}
