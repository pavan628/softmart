import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CategorySummary } from '@softmart/contracts';
import { Public } from '../../common/decorators/public.decorator';
import { CategoriesService } from './categories.service';

@ApiTags('Marketplace Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List active manufacturing software categories' })
  async listCategories(): Promise<CategorySummary[]> {
    return this.categoriesService.listCategories();
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get category details by slug' })
  async getCategoryBySlug(@Param('slug') slug: string): Promise<CategorySummary> {
    return this.categoriesService.getCategoryBySlug(slug);
  }
}
