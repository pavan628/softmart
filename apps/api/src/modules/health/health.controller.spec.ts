import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service';
import { FirebaseAdminService } from '../auth/firebase-admin.service';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;

  const mockPrismaService = {
    checkHealth: jest.fn(),
  };

  const mockFirebaseAdminService = {
    getStatus: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => (key === 'nodeEnv' ? 'test' : undefined)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: FirebaseAdminService, useValue: mockFirebaseAdminService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('returns ok status when PostgreSQL is reachable', async () => {
    mockPrismaService.checkHealth.mockResolvedValue({ status: 'up', latencyMs: 3 });
    mockFirebaseAdminService.getStatus.mockReturnValue({
      configured: false,
      mode: 'unconfigured',
    });

    const result = await controller.checkHealth();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('softmart-api');
    expect(result.checks.database).toEqual({ status: 'up', latencyMs: 3 });
  });

  it('returns degraded status when PostgreSQL is unreachable', async () => {
    mockPrismaService.checkHealth.mockResolvedValue({
      status: 'down',
      latencyMs: 12,
      error: 'Connection refused',
    });
    mockFirebaseAdminService.getStatus.mockReturnValue({
      configured: true,
      mode: 'service-account',
    });

    const result = await controller.checkHealth();

    expect(result.status).toBe('degraded');
    expect(result.checks.database.status).toBe('down');
    expect(result.checks.firebase.configured).toBe(true);
  });
});
