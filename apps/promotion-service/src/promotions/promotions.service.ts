import { BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';
import { ValidateCouponDto } from './dto/validate-coupon.dto';
import { Promotion } from './schemas/promotion.schema';
import { ProcessedWebhook } from './schemas/processed-webhook.schema';

@Injectable()
export class PromotionsService {
  constructor(
    @InjectModel(Promotion.name) private readonly promotions: Model<Promotion>,
    @InjectModel(ProcessedWebhook.name) private readonly processedWebhooks: Model<ProcessedWebhook>,
  ) {}

  async listAvailable() {
    const now = new Date();
    return this.promotions.find({ active: true, expiresAt: { $gt: now }, $expr: { $lt: ['$usageCount', '$usageLimit'] } })
      .select('-redemptionEventIds').sort({ expiresAt: 1 }).exec();
  }

  async listAll() {
    return this.promotions.find().sort({ createdAt: -1 }).exec();
  }

  async create(dto: CreatePromotionDto) {
    this.assertDiscount(dto.discountType, dto.discountValue);
    try {
      return await this.promotions.create({ ...dto, couponCode: this.normalizeCode(dto.couponCode), expiresAt: new Date(dto.expiresAt) });
    } catch (error) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Coupon code already exists');
      throw error;
    }
  }

  async update(id: string, dto: UpdatePromotionDto) {
    const current = await this.promotions.findById(id);
    if (!current) throw new NotFoundException('Promotion not found');
    this.assertDiscount(dto.discountType ?? current.discountType, dto.discountValue ?? current.discountValue);
    const update: Record<string, unknown> = { ...dto };
    if (dto.couponCode) update.couponCode = this.normalizeCode(dto.couponCode);
    if (dto.expiresAt) update.expiresAt = new Date(dto.expiresAt);
    try {
      const promotion = await this.promotions.findByIdAndUpdate(id, update, { new: true, runValidators: true });
      if (!promotion) throw new NotFoundException('Promotion not found');
      return promotion;
    } catch (error) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Coupon code already exists');
      throw error;
    }
  }

  async setActive(id: string, active: boolean) {
    const promotion = await this.promotions.findByIdAndUpdate(id, { active }, { new: true, runValidators: true });
    if (!promotion) throw new NotFoundException('Promotion not found');
    return promotion;
  }

  async remove(id: string): Promise<void> {
    const result = await this.promotions.findByIdAndDelete(id);
    if (!result) throw new NotFoundException('Promotion not found');
  }

  async validate(dto: ValidateCouponDto) {
    const promotion = await this.promotions.findOne({ couponCode: this.normalizeCode(dto.couponCode) });
    if (!promotion) throw new NotFoundException('Coupon code not found');
    if (!promotion.active) throw new UnprocessableEntityException('Coupon is inactive');
    if (promotion.expiresAt <= new Date()) throw new UnprocessableEntityException('Coupon has expired');
    if (promotion.usageCount >= promotion.usageLimit) throw new UnprocessableEntityException('Coupon usage limit has been reached');
    if (dto.orderAmount < promotion.minimumOrderAmount) {
      throw new UnprocessableEntityException(`Order minimum is ${promotion.minimumOrderAmount.toFixed(2)}`);
    }

    const rawDiscount = promotion.discountType === 'percentage'
      ? dto.orderAmount * promotion.discountValue / 100
      : promotion.discountValue;
    const discountAmount = this.money(Math.min(dto.orderAmount, rawDiscount));
    return {
      valid: true,
      couponCode: promotion.couponCode,
      discountAmount,
      totalAfterDiscount: this.money(dto.orderAmount - discountAmount),
    };
  }

  async recordRedemption(event: {
    eventId: string;
    eventType: string;
    data: { couponCode: string; orderId: string; userId: string; discountAmount: number };
  }): Promise<{ duplicate: boolean; usageCount?: number }> {
    const session = await this.promotions.db.startSession();
    let response: { duplicate: boolean; usageCount?: number } = { duplicate: false };
    try {
      await session.withTransaction(async () => {
        const existingEvent = await this.processedWebhooks.findOne({ eventId: event.eventId }).session(session);
        if (existingEvent) {
          response = { duplicate: true };
          return;
        }

        const promotion = await this.promotions.findOneAndUpdate(
          {
            couponCode: this.normalizeCode(event.data.couponCode),
          },
          { $inc: { usageCount: 1 } },
          { new: true, session },
        );
        if (!promotion) throw new ConflictException('Coupon is missing, inactive, expired, or at its usage limit');

        await this.processedWebhooks.create([{
          eventId: event.eventId,
          eventType: event.eventType,
          couponCode: promotion.couponCode,
          orderId: event.data.orderId,
          userId: event.data.userId,
          discountAmount: event.data.discountAmount,
        }], { session });
        response = { duplicate: false, usageCount: promotion.usageCount };
      });
    } catch (error) {
      if (this.isDuplicateKey(error) && await this.processedWebhooks.exists({ eventId: event.eventId })) {
        response = { duplicate: true };
      } else {
        throw error;
      }
    } finally {
      await session.endSession();
    }
    return response;
  }

  async adminSummary() {
    const [summary] = await this.promotions.aggregate([
      { $group: { _id: null, promotionCount: { $sum: 1 }, activeCount: { $sum: { $cond: ['$active', 1, 0] } }, totalRedemptions: { $sum: '$usageCount' } } },
    ]);
    return {
      promotionCount: summary?.promotionCount ?? 0,
      activeCount: summary?.activeCount ?? 0,
      totalRedemptions: summary?.totalRedemptions ?? 0,
      promotions: await this.listAll(),
    };
  }

  private assertDiscount(type: 'percentage' | 'fixed', value: number): void {
    if (!Number.isFinite(value) || value <= 0) throw new BadRequestException('Discount value must be positive');
    if (type === 'percentage' && value > 100) throw new BadRequestException('Percentage discount cannot exceed 100');
  }

  private normalizeCode(code: string): string {
    return code.trim().toUpperCase();
  }

  private money(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
  }

  private isDuplicateKey(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
  }
}