import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantType, UserRole } from '@softmart/contracts';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  function createMockContext(role?: UserRole): ExecutionContext {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          principal: role
            ? {
                userId: 'user-1',
                firebaseUid: 'fb-1',
                email: 'admin@datainseek.in',
                fullName: 'Platform Admin',
                role,
                tenantType: TenantType.PLATFORM,
                companyId: null,
                vendorId: null,
              }
            : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('allows access when no roles metadata is defined', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(createMockContext())).toBe(true);
  });

  it('allows access when principal holds one of the required roles', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([UserRole.PLATFORM_ADMIN, UserRole.PLATFORM_FINANCE]);

    expect(guard.canActivate(createMockContext(UserRole.PLATFORM_ADMIN))).toBe(true);
  });

  it('throws ForbiddenException when principal lacks required role', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.PLATFORM_ADMIN]);

    expect(() => guard.canActivate(createMockContext(UserRole.CUSTOMER_MEMBER))).toThrow(
      ForbiddenException,
    );
  });
});
