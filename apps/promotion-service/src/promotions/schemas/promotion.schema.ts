import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PromotionDocument = HydratedDocument<Promotion>;

@Schema({ timestamps: true, versionKey: false })
export class Promotion {
  @Prop({ required: true, unique: true, uppercase: true, trim: true, index: true }) couponCode: string;
  @Prop({ required: true, trim: true, maxlength: 500 }) description: string;
  @Prop({ required: true, enum: ['percentage', 'fixed'] }) discountType: 'percentage' | 'fixed';
  @Prop({ required: true, min: 0.01 }) discountValue: number;
  @Prop({ required: true, min: 0 }) minimumOrderAmount: number;
  @Prop({ required: true, index: true }) expiresAt: Date;
  @Prop({ required: true, min: 1 }) usageLimit: number;
  @Prop({ required: true, min: 0, default: 0 }) usageCount: number;
  @Prop({ required: true, default: true, index: true }) active: boolean;
}

export const PromotionSchema = SchemaFactory.createForClass(Promotion);