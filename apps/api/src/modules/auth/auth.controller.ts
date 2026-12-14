import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthSessionResponse,
  AuthenticatedPrincipal,
  DevAuthPersona,
} from '@softmart/contracts';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { SyncAuthDto } from './dto/sync-auth.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get authenticated SoftMart principal context',
    description:
      'Verifies the Firebase ID token via FirebaseAuthGuard and returns the resolved RBAC and tenant context.',
  })
  getMe(@CurrentUser() principal: AuthenticatedPrincipal): AuthSessionResponse {
    return this.authService.getSession(principal);
  }

  @Post('sync')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Sync verified Firebase identity with PostgreSQL user record',
    description:
      'Creates or updates the user profile on login and binds pre-invited company/vendor memberships.',
  })
  async syncUser(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: SyncAuthDto,
    @Req() req: Request,
  ): Promise<AuthSessionResponse> {
    return this.authService.syncAuthenticatedUser(principal, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Public()
  @Get('dev-personas')
  @ApiOperation({
    summary: 'List local development auth personas (disabled in staging/production)',
  })
  getDevPersonas(): DevAuthPersona[] {
    return this.authService.getDevPersonas();
  }
}
