import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SyncAuthDto {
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
