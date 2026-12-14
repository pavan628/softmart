import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class CreateDemoRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 'Sneha Deshmukh' })
  @IsString()
  @MaxLength(150)
  contactName!: string;

  @ApiProperty({ example: 'procurement@bharatforging.in' })
  @IsEmail()
  contactEmail!: string;

  @ApiPropertyOptional({ example: '+91-9820000002' })
  @IsString()
  @MaxLength(20)
  @IsOptional()
  contactPhone?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsInt()
  @Min(1)
  @IsOptional()
  plantCount?: number;

  @ApiPropertyOptional({ example: 'Weekday 3:00 PM IST' })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  preferredSlot?: string;

  @ApiPropertyOptional({ example: 'Need multi-plant BOM + GST ITC-04 job work walkthrough.' })
  @IsString()
  @MaxLength(2000)
  @IsOptional()
  requirements?: string;
}
