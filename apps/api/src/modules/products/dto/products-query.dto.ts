import { ApiPropertyOptional } from '@nestjs/swagger';
import { DeploymentModel } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class ListProductsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'manufacturing-erp' })
  @IsString()
  @MaxLength(120)
  @IsOptional()
  categorySlug?: string;

  @ApiPropertyOptional({ example: 'yantra-erp-solutions' })
  @IsString()
  @MaxLength(160)
  @IsOptional()
  vendorSlug?: string;

  @ApiPropertyOptional({ enum: DeploymentModel })
  @IsEnum(DeploymentModel)
  @IsOptional()
  deploymentModel?: DeploymentModel;

  @ApiPropertyOptional({ type: Boolean })
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  @IsOptional()
  gstCompliant?: boolean;

  @ApiPropertyOptional({ enum: ['averageRating', 'createdAt', 'name'], default: 'averageRating' })
  @IsIn(['averageRating', 'createdAt', 'name'])
  @IsOptional()
  override sortBy?: 'averageRating' | 'createdAt' | 'name' = 'averageRating';
}
