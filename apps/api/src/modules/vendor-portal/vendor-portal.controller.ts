import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedPrincipal,
  PaginationMeta,
  ProductStatus,
  UserRole,
  VendorCommissionsReportResponse,
  VendorDashboardSummary,
  VendorLeadItem,
  VendorProductItem,
  VendorSubscriptionsReportResponse,
} from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  CreateProductFeatureDto,
  CreateSubscriptionPlanDto,
  CreateVendorProductDto,
  ListVendorCommissionsQueryDto,
  ListVendorLeadsQueryDto,
  ListVendorProductsQueryDto,
  UpdateVendorLeadDto,
  UpdateVendorProductDto,
} from './dto/vendor-portal.dto';
import { VendorPortalService } from './vendor-portal.service';

@ApiTags('Vendor Portal')
@ApiBearerAuth()
@Roles(UserRole.VENDOR_ADMIN, UserRole.VENDOR_MEMBER)
@Controller('vendor-portal')
export class VendorPortalController {
  constructor(private readonly vendorPortalService: VendorPortalService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get vendor workspace KPI summary' })
  async getDashboard(
    @CurrentUser() principal: AuthenticatedPrincipal,
  ): Promise<VendorDashboardSummary> {
    return this.vendorPortalService.getDashboard(principal);
  }

  @Get('products')
  @ApiOperation({ summary: 'List vendor-owned products across all statuses' })
  async listProducts(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Query() query: ListVendorProductsQueryDto,
  ): Promise<{ items: VendorProductItem[]; meta: PaginationMeta }> {
    return this.vendorPortalService.listProducts(principal, query);
  }

  @Post('products')
  @Roles(UserRole.VENDOR_ADMIN)
  @ApiOperation({ summary: 'Create a new draft product (VENDOR_ADMIN)' })
  async createProduct(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: CreateVendorProductDto,
  ): Promise<VendorProductItem> {
    return this.vendorPortalService.createProduct(principal, dto);
  }

  @Patch('products/:productId')
  @Roles(UserRole.VENDOR_ADMIN)
  @ApiOperation({ summary: 'Update vendor-owned product details (VENDOR_ADMIN)' })
  async updateProduct(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateVendorProductDto,
  ): Promise<VendorProductItem> {
    return this.vendorPortalService.updateProduct(principal, productId, dto);
  }

  @Post('products/:productId/submit')
  @Roles(UserRole.VENDOR_ADMIN)
  @ApiOperation({ summary: 'Submit draft product for platform admin review (VENDOR_ADMIN)' })
  async submitProductForReview(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<{ id: string; status: ProductStatus }> {
    return this.vendorPortalService.submitProductForReview(principal, productId);
  }

  @Post('products/:productId/plans')
  @Roles(UserRole.VENDOR_ADMIN)
  @ApiOperation({ summary: 'Add or update an INR subscription plan (VENDOR_ADMIN)' })
  async addPlan(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateSubscriptionPlanDto,
  ) {
    return this.vendorPortalService.addSubscriptionPlan(principal, productId, dto);
  }

  @Post('products/:productId/features')
  @Roles(UserRole.VENDOR_ADMIN)
  @ApiOperation({ summary: 'Add a product capability feature (VENDOR_ADMIN)' })
  async addFeature(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateProductFeatureDto,
  ) {
    return this.vendorPortalService.addProductFeature(principal, productId, dto);
  }

  @Get('leads')
  @ApiOperation({ summary: 'List demo request leads for this vendor' })
  async listLeads(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Query() query: ListVendorLeadsQueryDto,
  ): Promise<{ items: VendorLeadItem[]; meta: PaginationMeta }> {
    return this.vendorPortalService.listLeads(principal, query);
  }

  @Patch('leads/:leadId')
  @ApiOperation({ summary: 'Update demo request lead status, schedule, and notes' })
  async updateLead(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('leadId', ParseUUIDPipe) leadId: string,
    @Body() dto: UpdateVendorLeadDto,
  ): Promise<VendorLeadItem> {
    return this.vendorPortalService.updateLead(principal, leadId, dto);
  }

  @Get('reports/subscriptions')
  @ApiOperation({ summary: 'Get vendor-scoped subscription reports' })
  async getSubscriptionsReport(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Query() query: PaginationQueryDto,
  ): Promise<VendorSubscriptionsReportResponse> {
    return this.vendorPortalService.getSubscriptionsReport(principal, query);
  }

  @Get('reports/commissions')
  @ApiOperation({ summary: 'Get vendor-scoped commission reports and rate' })
  async getCommissionsReport(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Query() query: ListVendorCommissionsQueryDto,
  ): Promise<VendorCommissionsReportResponse> {
    return this.vendorPortalService.getCommissionsReport(principal, query);
  }
}
