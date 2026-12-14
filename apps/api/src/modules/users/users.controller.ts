import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedPrincipal, PaginationMeta, UserRole, UserSummary } from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ListUsersQueryDto, UpdateProfileDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  async getMyProfile(@CurrentUser() principal: AuthenticatedPrincipal): Promise<UserSummary> {
    return this.usersService.getById(principal.userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile' })
  async updateMyProfile(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserSummary> {
    return this.usersService.updateOwnProfile(principal.userId, dto);
  }

  @Get()
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'List all platform users (Platform Admin only)' })
  async listUsers(
    @Query() query: ListUsersQueryDto,
  ): Promise<{ items: UserSummary[]; meta: PaginationMeta }> {
    return this.usersService.listUsers(query);
  }
}
