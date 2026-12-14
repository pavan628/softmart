import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedPrincipal,
  CompanyMemberSummary,
  CompanySummary,
} from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CompaniesService } from './companies.service';
import { AddCompanyMemberDto, CreateCompanyDto, UpdateCompanyDto } from './dto/companies.dto';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a manufacturing buyer company and become CUSTOMER_ADMIN' })
  async registerCompany(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: CreateCompanyDto,
  ): Promise<CompanySummary> {
    return this.companiesService.registerCompany(principal, dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get authenticated user’s buyer company' })
  async getMyCompany(
    @CurrentUser() principal: AuthenticatedPrincipal,
  ): Promise<CompanySummary> {
    return this.companiesService.getMyCompany(principal);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get buyer company by ID (tenant-isolated)' })
  async getCompanyById(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CompanySummary> {
    return this.companiesService.getCompanyById(principal, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update buyer company profile (CUSTOMER_ADMIN or PLATFORM_ADMIN)' })
  async updateCompany(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompanyDto,
  ): Promise<CompanySummary> {
    return this.companiesService.updateCompany(principal, id, dto);
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'List company members (tenant-isolated)' })
  async listMembers(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CompanyMemberSummary[]> {
    return this.companiesService.listMembers(principal, id);
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Invite or add a company member (CUSTOMER_ADMIN or PLATFORM_ADMIN)' })
  async addMember(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddCompanyMemberDto,
  ): Promise<CompanyMemberSummary> {
    return this.companiesService.addMember(principal, id, dto);
  }

  @Delete(':id/members/:memberId')
  @ApiOperation({ summary: 'Remove a company member (CUSTOMER_ADMIN or PLATFORM_ADMIN)' })
  async removeMember(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<{ removed: boolean }> {
    return this.companiesService.removeMember(principal, id, memberId);
  }
}
