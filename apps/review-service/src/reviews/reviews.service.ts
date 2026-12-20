import { BadGatewayException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { Review, ReviewDocument } from './schemas/review.schema';
import { EligibleOrder } from './schemas/eligible-order.schema';
import { ProcessedWebhook } from './schemas/processed-webhook.schema';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviews: Model<Review>,
    @InjectModel(EligibleOrder.name) private readonly eligibleOrders: Model<EligibleOrder>,
    @InjectModel(ProcessedWebhook.name) private readonly processedWebhooks: Model<ProcessedWebhook>,
    private readonly config: ConfigService,
  ) {}

  async create(userId: string, dto: CreateReviewDto): Promise<ReviewDocument> {
    const eligibility = await this.eligibleOrders.findOne({
      orderId: dto.orderId,
      userId,
      restaurantId: dto.restaurantId,
      orderCompleted: true,
    });
    if (!eligibility) throw new ForbiddenException('A completed order for this restaurant is required');

    await this.assertRestaurantExists(dto.restaurantId);
    try {
      return await this.reviews.create({ ...dto, userId });
    } catch (error) {
      if (this.isDuplicateKey(error)) throw new ConflictException('A review already exists for this order');
      throw error;
    }
  }

  async listForRestaurant(restaurantId: string): Promise<ReviewDocument[]> {
    return this.reviews.find({ restaurantId, moderationStatus: 'published' }).sort({ createdAt: -1 }).exec();
  }

  async ratingForRestaurant(restaurantId: string): Promise<{ restaurantId: string; averageRating: number; reviewCount: number }> {
    const [result] = await this.reviews.aggregate([
      { $match: { restaurantId, moderationStatus: 'published' } },
      { $group: { _id: '$restaurantId', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
    ]);
    return {
      restaurantId,
      averageRating: result ? Math.round(result.averageRating * 100) / 100 : 0,
      reviewCount: result?.reviewCount ?? 0,
    };
  }

  async update(id: string, userId: string, isAdmin: boolean, dto: UpdateReviewDto): Promise<ReviewDocument> {
    const review = await this.reviews.findById(id);
    if (!review) throw new NotFoundException('Review not found');
    if (!isAdmin && review.userId !== userId) throw new ForbiddenException('You can only edit your own review');
    Object.assign(review, dto);
    return review.save();
  }

  async remove(id: string, userId: string, isAdmin: boolean): Promise<void> {
    const review = await this.reviews.findById(id);
    if (!review) throw new NotFoundException('Review not found');
    if (!isAdmin && review.userId !== userId) throw new ForbiddenException('You can only delete your own review');
    await review.deleteOne();
  }

  async listForModeration(): Promise<ReviewDocument[]> {
    return this.reviews.find().sort({ createdAt: -1 }).exec();
  }

  async moderate(id: string, status: 'published' | 'hidden'): Promise<ReviewDocument> {
    const review = await this.reviews.findByIdAndUpdate(id, { moderationStatus: status }, { new: true, runValidators: true });
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  async acceptWebhook(event: { eventId: string; eventType: string; data: { orderId: string; userId: string; restaurantId: string } }): Promise<{ duplicate: boolean }> {
    const existing = await this.processedWebhooks.findOne({ eventId: event.eventId });
    if (existing) return { duplicate: true };

    const flag = event.eventType === 'order.completed' ? 'orderCompleted' : 'deliveryCompleted';
    try {
      await this.eligibleOrders.updateOne(
        { orderId: event.data.orderId, userId: event.data.userId, restaurantId: event.data.restaurantId },
        { $set: { [flag]: true }, $setOnInsert: { orderId: event.data.orderId, userId: event.data.userId, restaurantId: event.data.restaurantId } },
        { upsert: true, runValidators: true },
      );
      await this.processedWebhooks.create({ eventId: event.eventId, eventType: event.eventType });
    } catch (error) {
      if (this.isDuplicateKey(error)) return { duplicate: true };
      throw error;
    }
    return { duplicate: false };
  }

  private async assertRestaurantExists(restaurantId: string): Promise<void> {
    const baseUrl = this.config.get<string>('RESTAURANT_SERVICE_URL');
    if (!baseUrl) return;
    try {
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/restaurants/${encodeURIComponent(restaurantId)}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (response.status === 404) throw new NotFoundException('Restaurant not found');
      if (!response.ok) throw new BadGatewayException('Restaurant Service could not validate the restaurant');
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadGatewayException) throw error;
      throw new BadGatewayException('Restaurant Service is unavailable');
    }
  }

  private isDuplicateKey(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
  }
}