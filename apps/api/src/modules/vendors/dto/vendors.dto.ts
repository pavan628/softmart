import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@softmart/contracts';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class RegisterVendorDto {
  @ApiProperty({ example: 'YantraERP Solutions Pvt. Ltd.' })
  @IsString()
  @MaxLength(200)
  legalName!: string;

  @ApiProperty({ example: 'YantraERP' })
  @IsString()
  @MaxLength(160)
  displayName!: string;

  @ApiProperty({ example: 'yantra-erp-solutions' })
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase alphanumeric with hyphens.' })
  @MaxLength(160)
  slug!: string;

  @ApiPropertyOptional({ example: '29AABCY5678G1Z2' })
  @Matches(GSTIN_REGEX, { message: 'Invalid Indian GSTIN format.' })
  @IsOptional()
  gstin?: string;

  @ApiProperty({ example: 'support@yantraerp.in' })
  @IsEmail()
  supportEmail!: string;

  @ApiProperty({ example: 'https://yantraerp.example.in' })
  @IsUrl({ require_protocol: true })
  websiteUrl!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'Bengaluru' })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  headquartersCity?: string;

  @ApiPropertyOptional({ example: 'Karnataka' })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  headquartersState?: string;

  @ApiPropertyOptional({ example: 'Co-Founder & CTO' })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  jobTitle?: string;
}

export class AddVendorMemberDto {
  @ApiProperty({ example: 'sales@yantraerp.in' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Karthik Iyer' })
  @IsString()
  @MaxLength(150)
  fullName!: string;

  @ApiPropertyOptional({ example: 'Enterprise Sales Lead' })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  jobTitle?: string;

  @ApiProperty({ enum: [UserRole.VENDOR_ADMIN, UserRole.VENDOR_MEMBER] })
  @IsIn([UserRole.VENDOR_ADMIN, UserRole.VENDOR_MEMBER])
  role!: UserRole.VENDOR_ADMIN | UserRole.VENDOR_MEMBER;
}
