import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedPrincipal, CustomerReviewItem, UserRole } from '@softmart/contracts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('Reviews')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER_ADMIN, UserRole.CUSTOMER_MEMBER)
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit or update a product review for your buyer company' })
  async upsertReview(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: CreateReviewDto,
  ): Promise<CustomerReviewItem> {
    return this.reviewsService.upsertReview(principal, dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'List reviews written by your manufacturing company' })
  async listMyReviews(
    @CurrentUser() principal: AuthenticatedPrincipal,
  ): Promise<CustomerReviewItem[]> {
    return this.reviewsService.listMyCompanyReviews(principal);
  }
}
