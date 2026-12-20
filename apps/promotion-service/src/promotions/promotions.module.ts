import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { RolesGuard } from '../common/auth/roles.guard';
import { WebhookSignatureGuard } from '../common/webhook-signature.guard';
import { ProcessedWebhook, ProcessedWebhookSchema } from './schemas/processed-webhook.schema';
import { Promotion, PromotionSchema } from './schemas/promotion.schema';
import { PromotionsController } from './promotions.controller';
import { PromotionsService } from './promotions.service';

@Module({
  imports: [
    JwtModule.register({}),
    MongooseModule.forFeature([
      { name: Promotion.name, schema: PromotionSchema },
      { name: ProcessedWebhook.name, schema: ProcessedWebhookSchema },
    ]),
  ],
  controllers: [PromotionsController],
  providers: [PromotionsService, JwtAuthGuard, RolesGuard, WebhookSignatureGuard],
})
export class PromotionsModule {}