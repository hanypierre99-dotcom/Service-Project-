import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type EligibleOrderDocument = HydratedDocument<EligibleOrder>;

@Schema({ timestamps: true, versionKey: false })
export class EligibleOrder {
  @Prop({ required: true, unique: true, index: true }) orderId: string;
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) restaurantId: string;
  @Prop({ default: false }) orderCompleted: boolean;
  @Prop({ default: false }) deliveryCompleted: boolean;
}

export const EligibleOrderSchema = SchemaFactory.createForClass(EligibleOrder);