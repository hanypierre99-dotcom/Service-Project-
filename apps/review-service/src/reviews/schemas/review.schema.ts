import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: true, versionKey: false })
export class Review {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) restaurantId: string;
  @Prop({ required: true, index: true }) orderId: string;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop({ required: true, trim: true, maxlength: 2000 }) comment: string;
  @Prop({ type: String, enum: ['published', 'hidden'], default: 'published', index: true }) moderationStatus: string;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
ReviewSchema.index({ userId: 1, orderId: 1 }, { unique: true });
ReviewSchema.index({ restaurantId: 1, moderationStatus: 1, createdAt: -1 });