import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { RolesGuard } from '../common/auth/roles.guard';
import { WebhookSignatureGuard } from '../common/webhook-signature.guard';
import { EligibleOrder, EligibleOrderSchema } from './schemas/eligible-order.schema';
import { ProcessedWebhook, ProcessedWebhookSchema } from './schemas/processed-webhook.schema';
import { Review, ReviewSchema } from './schemas/review.schema';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';

@Module({
  imports: [
    JwtModule.register({}),
    MongooseModule.forFeature([
      { name: Review.name, schema: ReviewSchema },
      { name: EligibleOrder.name, schema: EligibleOrderSchema },
      { name: ProcessedWebhook.name, schema: ProcessedWebhookSchema },
    ]),
  ],
  controllers: [ReviewsController],
  providers: [ReviewsService, JwtAuthGuard, RolesGuard, WebhookSignatureGuard],
})
export class ReviewsModule {}