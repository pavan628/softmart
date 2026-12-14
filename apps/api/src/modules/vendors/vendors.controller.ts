import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedPrincipal,
  PublicVendorCard,
  PublicVendorProfile,
  VendorMemberSummary,
  VendorSummary,
} from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AddVendorMemberDto, RegisterVendorDto } from './dto/vendors.dto';
import { VendorsService } from './vendors.service';

@ApiTags('Vendors')
@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'List approved manufacturing SaaS vendors' })
  async listPublicVendors(): Promise<PublicVendorCard[]> {
    return this.vendorsService.listPublicVendors();
  }

  @Public()
  @Get('public/:slug')
  @ApiOperation({ summary: 'Get public vendor profile and published products' })
  async getPublicVendorBySlug(@Param('slug') slug: string): Promise<PublicVendorProfile> {
    return this.vendorsService.getPublicVendorBySlug(slug);
  }

  @Post('register')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register a SaaS vendor workspace (PENDING admin approval)' })
  async registerVendor(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: RegisterVendorDto,
  ): Promise<VendorSummary> {
    return this.vendorsService.registerVendor(principal, dto);
  }

  @Get('my')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user’s vendor workspace' })
  async getMyVendor(
    @CurrentUser() principal: AuthenticatedPrincipal,
  ): Promise<VendorSummary> {
    return this.vendorsService.getMyVendor(principal);
  }

  @Get(':id/members')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List vendor team members (tenant-isolated)' })
  async listMembers(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<VendorMemberSummary[]> {
    return this.vendorsService.listMembers(principal, id);
  }

  @Post(':id/members')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Invite or add a vendor team member (VENDOR_ADMIN or PLATFORM_ADMIN)' })
  async addMember(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddVendorMemberDto,
  ): Promise<VendorMemberSummary> {
    return this.vendorsService.addMember(principal, id, dto);
  }
}
