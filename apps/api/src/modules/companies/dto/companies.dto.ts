import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@softmart/contracts';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

export class CreateCompanyDto {
  @ApiProperty({ example: 'Bharat Forging Works Pvt. Ltd.' })
  @IsString()
  @MaxLength(200)
  legalName!: string;

  @ApiPropertyOptional({ example: 'Bharat Forging' })
  @IsString()
  @MaxLength(200)
  @IsOptional()
  tradeName?: string;

  @ApiPropertyOptional({ example: '27AABCB1234F1Z5' })
  @Matches(GSTIN_REGEX, { message: 'Invalid Indian GSTIN format.' })
  @IsOptional()
  gstin?: string;

  @ApiPropertyOptional({ example: 'AABCB1234F' })
  @Matches(PAN_REGEX, { message: 'Invalid Indian PAN format.' })
  @IsOptional()
  pan?: string;

  @ApiProperty({ example: 'Automotive & Forging' })
  @IsString()
  @MaxLength(120)
  industrySector!: string;

  @ApiPropertyOptional({ example: 'accounts@bharatforging.in' })
  @IsEmail()
  @IsOptional()
  billingEmail?: string;

  @ApiProperty({ example: 'Pune' })
  @IsString()
  @MaxLength(100)
  city!: string;

  @ApiProperty({ example: 'Maharashtra' })
  @IsString()
  @MaxLength(100)
  state!: string;

  @ApiPropertyOptional({ example: 340 })
  @IsInt()
  @Min(1)
  @IsOptional()
  employeeCount?: number;

  @ApiPropertyOptional({ example: 'https://bharatforging.example.in' })
  @IsUrl({ require_protocol: true })
  @IsOptional()
  websiteUrl?: string;

  @ApiPropertyOptional({ example: 'Head of Procurement & IT' })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  jobTitle?: string;
}

export class UpdateCompanyDto {
  @ApiPropertyOptional()
  @IsString()
  @MaxLength(200)
  @IsOptional()
  tradeName?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  billingEmail?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(120)
  @IsOptional()
  industrySector?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(100)
  @IsOptional()
  city?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(100)
  @IsOptional()
  state?: string;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  @IsOptional()
  employeeCount?: number;

  @ApiPropertyOptional()
  @IsUrl({ require_protocol: true })
  @IsOptional()
  websiteUrl?: string;
}

export class AddCompanyMemberDto {
  @ApiProperty({ example: 'plant.lead@bharatforging.in' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Vikram Joshi' })
  @IsString()
  @MaxLength(150)
  fullName!: string;

  @ApiPropertyOptional({ example: 'Plant IT Manager' })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  jobTitle?: string;

  @ApiProperty({ enum: [UserRole.CUSTOMER_ADMIN, UserRole.CUSTOMER_MEMBER] })
  @IsIn([UserRole.CUSTOMER_ADMIN, UserRole.CUSTOMER_MEMBER])
  role!: UserRole.CUSTOMER_ADMIN | UserRole.CUSTOMER_MEMBER;
}
