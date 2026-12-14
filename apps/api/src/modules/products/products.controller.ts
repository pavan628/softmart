import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ProductCatalogueResponse, ProductDetailItem } from '@softmart/contracts';
import { Public } from '../../common/decorators/public.decorator';
import { ListProductsQueryDto } from './dto/products-query.dto';
import { ProductsService } from './products.service';

@ApiTags('Marketplace Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search, filter, and sort published manufacturing SaaS products' })
  async listProducts(
    @Query() query: ListProductsQueryDto,
  ): Promise<ProductCatalogueResponse> {
    return this.productsService.listPublicProducts(query);
  }

  @Public()
  @Get('compare')
  @ApiOperation({ summary: 'Compare up to 4 published products side-by-side' })
  @ApiQuery({ name: 'slugs', required: true, example: 'yantra-shopfloor-erp,udyogflow-iatf-qms' })
  async compareProducts(@Query('slugs') slugs = ''): Promise<ProductDetailItem[]> {
    return this.productsService.compareProducts(slugs.split(','));
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get detailed product page data by slug' })
  async getProductBySlug(@Param('slug') slug: string): Promise<ProductDetailItem> {
    return this.productsService.getPublicProductBySlug(slug);
  }
}
