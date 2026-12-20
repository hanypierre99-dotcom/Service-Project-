import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest } from '../common/auth/auth.types';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { RolesGuard } from '../common/auth/roles.guard';
import { Roles } from '../common/auth/roles.decorator';
import { WebhookSignatureGuard } from '../common/webhook-signature.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { ModerateReviewDto } from './dto/moderate-review.dto';
import { ReviewWebhookDto } from './dto/review-webhook.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewsService } from './reviews.service';

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('restaurants/:restaurantId/reviews')
  list(@Param('restaurantId') restaurantId: string) {
    return this.reviews.listForRestaurant(restaurantId);
  }

  @Get('restaurants/:restaurantId/rating')
  rating(@Param('restaurantId') restaurantId: string) {
    return this.reviews.ratingForRestaurant(restaurantId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('customer', 'admin')
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateReviewDto) {
    return this.reviews.create(request.user.id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('customer', 'admin')
  update(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateReviewDto) {
    return this.reviews.update(id, request.user.id, request.user.roles.includes('admin'), dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('customer', 'admin')
  remove(@Req() request: AuthenticatedRequest, @Param('id') id: string): Promise<void> {
    return this.reviews.remove(id, request.user.id, request.user.roles.includes('admin'));
  }

  @Get('admin/reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  listForModeration() {
    return this.reviews.listForModeration();
  }

  @Patch('admin/reviews/:id/moderation')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  moderate(@Param('id') id: string, @Body() dto: ModerateReviewDto) {
    return this.reviews.moderate(id, dto.status);
  }

  @Post('webhooks/events')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(WebhookSignatureGuard)
  acceptWebhook(@Body() dto: ReviewWebhookDto) {
    return this.reviews.acceptWebhook(dto);
  }
}