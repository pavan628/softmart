import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheckResponse } from '@softmart/contracts';
import { Public } from '../../common/decorators/public.decorator';
import { HealthService } from './health.service';

@ApiTags('System')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Service liveness and readiness check',
    description:
      'Reports API status, PostgreSQL connectivity latency, and Firebase Admin initialization state.',
  })
  async checkHealth(): Promise<HealthCheckResponse> {
    return this.healthService.getHealth();
  }
}
