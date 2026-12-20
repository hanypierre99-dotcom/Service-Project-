import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { RolesGuard } from '../common/auth/roles.guard';
import { Roles } from '../common/auth/roles.decorator';
import { WebhookSignatureGuard } from '../common/webhook-signature.guard';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { PromotionWebhookDto } from './dto/promotion-webhook.dto';
import { SetPromotionStatusDto } from './dto/set-promotion-status.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';
import { ValidateCouponDto } from './dto/validate-coupon.dto';
import { PromotionsService } from './promotions.service';

@Controller()
export class PromotionsController {
  constructor(private readonly promotions: PromotionsService) {}

  @Get()
  listAvailable() {
    return this.promotions.listAvailable();
  }

  @Post('validate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('customer', 'admin', 'service')
  validate(@Body() dto: ValidateCouponDto) {
    return this.promotions.validate(dto);
  }

  @Get('admin/promotions/summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  summary() {
    return this.promotions.adminSummary();
  }

  @Get('admin/promotions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  listAll() {
    return this.promotions.listAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  create(@Body() dto: CreatePromotionDto) {
    return this.promotions.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  update(@Param('id') id: string, @Body() dto: UpdatePromotionDto) {
    return this.promotions.update(id, dto);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  setActive(@Param('id') id: string, @Body() dto: SetPromotionStatusDto) {
    return this.promotions.setActive(id, dto.active);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  remove(@Param('id') id: string): Promise<void> {
    return this.promotions.remove(id);
  }

  @Post('webhooks/events')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(WebhookSignatureGuard)
  redeemed(@Body() dto: PromotionWebhookDto) {
    return this.promotions.recordRedemption(dto);
  }
}