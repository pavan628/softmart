import { ForbiddenException } from '@nestjs/common';
import { AuthenticatedPrincipal, TenantType, UserRole } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const mockPrisma = {
    notification: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const userA: AuthenticatedPrincipal = {
    userId: 'user-a',
    firebaseUid: 'fb-a',
    email: 'a@bharatforging.in',
    fullName: 'User A',
    role: UserRole.CUSTOMER_ADMIN,
    tenantType: TenantType.CUSTOMER_COMPANY,
    companyId: 'comp-1',
    vendorId: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NotificationsService(mockPrisma as unknown as PrismaService);
  });

  it('blocks marking another user notification as read with ForbiddenException', async () => {
    mockPrisma.notification.findUnique.mockResolvedValue({
      id: 'notif-1',
      userId: 'user-b',
      isRead: false,
    });

    await expect(service.markAsRead(userA, 'notif-1')).rejects.toThrow(ForbiddenException);
  });
});
