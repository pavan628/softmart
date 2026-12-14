import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedPrincipal, DemoRequestItem } from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DemoRequestsService } from './demo-requests.service';
import { CreateDemoRequestDto } from './dto/demo-requests.dto';

@ApiTags('Demo Requests')
@ApiBearerAuth()
@Controller('demo-requests')
export class DemoRequestsController {
  constructor(private readonly demoRequestsService: DemoRequestsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a product demo request for your manufacturing company' })
  async createDemoRequest(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: CreateDemoRequestDto,
  ): Promise<DemoRequestItem> {
    return this.demoRequestsService.createDemoRequest(principal, dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'List demo requests submitted by your manufacturing company' })
  async listMyCompanyDemoRequests(
    @CurrentUser() principal: AuthenticatedPrincipal,
  ): Promise<DemoRequestItem[]> {
    return this.demoRequestsService.listMyCompanyDemoRequests(principal);
  }
}
