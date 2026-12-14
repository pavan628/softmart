import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthCheckResponse } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { FirebaseAdminService } from '../auth/firebase-admin.service';

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly firebaseAdmin: FirebaseAdminService,
  ) {}

  async getHealth(): Promise<HealthCheckResponse> {
    const dbCheck = await this.prisma.checkHealth();
    const firebaseCheck = this.firebaseAdmin.getStatus();

    const status = dbCheck.status === 'up' ? 'ok' : 'degraded';

    return {
      status,
      service: 'softmart-api',
      version: '0.1.0',
      environment: this.configService.get<string>('nodeEnv') ?? 'development',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      checks: {
        database: dbCheck,
        firebase: firebaseCheck,
      },
    };
  }
}
