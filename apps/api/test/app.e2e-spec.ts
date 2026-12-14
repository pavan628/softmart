import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('SoftMart API Foundation & Public Marketplace (e2e)', () => {
  let app: INestApplication;

  const mockPrismaService = {
    onModuleInit: jest.fn(),
    onModuleDestroy: jest.fn(),
    checkHealth: jest.fn().mockResolvedValue({ status: 'up', latencyMs: 2 }),
    user: {
      findUnique: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
    company: {
      findUnique: jest.fn().mockResolvedValue(null),
    },
    category: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'cat-1',
          name: 'Manufacturing ERP',
          slug: 'manufacturing-erp',
          description: 'BOM and GST ERP',
          displayOrder: 1,
          _count: { products: 1 },
        },
      ]),
      findFirst: jest.fn().mockResolvedValue(null),
    },
    product: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue(null),
    },
    vendor: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    },
  };

  beforeAll(async () => {
    process.env.NODE_ENV = 'development';
    process.env.ALLOW_DEV_MOCK_AUTH = 'true';
    process.env.DATABASE_URL = 'postgresql://softmart:softmart@localhost:5432/softmart_test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns wrapped success response', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.service).toBe('softmart-api');
  });

  it('GET /api/v1/auth/me rejects unauthenticated requests with 401 envelope', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  });

  it('GET /api/v1/auth/me resolves authenticated dev persona principal', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer dev-mock:seed-customer-admin')
      .expect(200);

    expect(response.body.data.principal.role).toBe('CUSTOMER_ADMIN');
  });

  it('GET /api/v1/users denies non-platform-admin roles with 403', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', 'Bearer dev-mock:seed-customer-admin')
      .expect(403);
  });

  it('GET /api/v1/users allows PLATFORM_ADMIN', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', 'Bearer dev-mock:seed-platform-admin')
      .expect(200);
  });

  it('GET /api/v1/companies/:id denies cross-tenant access with 403', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/companies/11111111-1111-4111-8111-111111111111')
      .set('Authorization', 'Bearer dev-mock:seed-customer-admin')
      .expect(403);
  });

  it('GET /api/v1/categories is public and returns categories', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/categories').expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data[0].slug).toBe('manufacturing-erp');
  });

  it('GET /api/v1/products and /api/v1/vendors/public are public', async () => {
    await request(app.getHttpServer()).get('/api/v1/products').expect(200);
    await request(app.getHttpServer()).get('/api/v1/vendors/public').expect(200);
  });

  it('GET /api/v1/vendor-portal/dashboard denies CUSTOMER_ADMIN with 403', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/vendor-portal/dashboard')
      .set('Authorization', 'Bearer dev-mock:seed-customer-admin')
      .expect(403);
  });

  it('GET /api/v1/vendor-portal/products denies VENDOR_ADMIN without linked vendorId with 403', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/vendor-portal/products')
      .set('Authorization', 'Bearer dev-mock:seed-vendor-admin')
      .expect(403);
  });

  it('GET /api/v1/customer-portal/dashboard denies VENDOR_ADMIN with 403', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/customer-portal/dashboard')
      .set('Authorization', 'Bearer dev-mock:seed-vendor-admin')
      .expect(403);
  });

  it('POST /api/v1/reviews denies VENDOR_ADMIN with 403', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/reviews')
      .set('Authorization', 'Bearer dev-mock:seed-vendor-admin')
      .send({
        productId: '11111111-1111-4111-8111-111111111111',
        rating: 5,
        title: 'Self review attempt',
        body: 'Should be blocked by role guard',
      })
      .expect(403);
  });
});
