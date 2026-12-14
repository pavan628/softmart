import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  BillingCycle,
  CommissionStatus,
  DemoRequestStatus,
  DeploymentModel,
  ProductStatus,
} from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateVendorProductDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: 'Yantra ShopFloor ERP' })
  @IsString()
  @MaxLength(180)
  name!: string;

  @ApiProperty({ example: 'yantra-shopfloor-erp' })
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase alphanumeric with hyphens.' })
  @MaxLength(180)
  slug!: string;

  @ApiProperty({ example: 'Multi-plant BOM, MRP & GST e-Invoicing for Indian Factories' })
  @IsString()
  @MaxLength(240)
  tagline!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiProperty({ enum: DeploymentModel })
  @IsEnum(DeploymentModel)
  deploymentModel!: DeploymentModel;

  @ApiProperty({ example: 'MSME & Mid-Market (25-500 employees)' })
  @IsString()
  @MaxLength(120)
  targetSegment!: string;

  @ApiProperty({ default: true })
  @IsBoolean()
  gstCompliant!: boolean;

  @ApiProperty({ example: 'https://yantraerp.example.in/checkout/softmart' })
  @IsUrl({ require_protocol: true })
  vendorCheckoutUrl!: string;

  @ApiPropertyOptional()
  @IsUrl({ require_protocol: true })
  @IsOptional()
  demoVideoUrl?: string;
}

export class UpdateVendorProductDto {
  @ApiPropertyOptional()
  @IsString()
  @MaxLength(180)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(240)
  @IsOptional()
  tagline?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: DeploymentModel })
  @IsEnum(DeploymentModel)
  @IsOptional()
  deploymentModel?: DeploymentModel;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(120)
  @IsOptional()
  targetSegment?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  gstCompliant?: boolean;

  @ApiPropertyOptional()
  @IsUrl({ require_protocol: true })
  @IsOptional()
  vendorCheckoutUrl?: string;

  @ApiPropertyOptional()
  @IsUrl({ require_protocol: true })
  @IsOptional()
  demoVideoUrl?: string;
}

export class CreateSubscriptionPlanDto {
  @ApiProperty({ example: 'Growth Plant (Annual)' })
  @IsString()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'growth-annual' })
  @Matches(SLUG_REGEX, { message: 'Plan code must be lowercase alphanumeric with hyphens.' })
  @MaxLength(80)
  code!: string;

  @ApiProperty({ enum: BillingCycle })
  @IsEnum(BillingCycle)
  billingCycle!: BillingCycle;

  @ApiProperty({ example: 144000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  priceInr!: number;

  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(1)
  minSeats!: number;

  @ApiPropertyOptional({ example: 50 })
  @IsInt()
  @Min(1)
  @IsOptional()
  maxSeats?: number;

  @ApiProperty({ example: 14 })
  @IsInt()
  @Min(0)
  trialDays!: number;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  featuresSummary?: string[];
}

export class CreateProductFeatureDto {
  @ApiProperty({ example: 'Multi-level BOM & Routing' })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'Production' })
  @IsString()
  @MaxLength(80)
  @IsOptional()
  categoryTag?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isHighlight?: boolean;
}

export class ListVendorProductsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ProductStatus })
  @IsEnum(ProductStatus)
  @IsOptional()
  status?: ProductStatus;
}

export class ListVendorLeadsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: DemoRequestStatus })
  @IsEnum(DemoRequestStatus)
  @IsOptional()
  status?: DemoRequestStatus;
}

export class UpdateVendorLeadDto {
  @ApiProperty({ enum: DemoRequestStatus })
  @IsEnum(DemoRequestStatus)
  status!: DemoRequestStatus;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(2000)
  @IsOptional()
  vendorNotes?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  scheduledAt?: string;
}

export class ListVendorCommissionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CommissionStatus })
  @IsEnum(CommissionStatus)
  @IsOptional()
  status?: CommissionStatus;
}
