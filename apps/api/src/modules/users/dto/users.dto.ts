import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@softmart/contracts';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Sneha Deshmukh' })
  @IsString()
  @MaxLength(150)
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ example: '+91-9820000002' })
  @IsString()
  @MaxLength(20)
  @IsOptional()
  phone?: string;
}

export class ListUsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: UserRole })
  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;
}
