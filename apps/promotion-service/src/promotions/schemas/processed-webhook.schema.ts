import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, versionKey: false })
export class ProcessedWebhook {
  @Prop({ required: true, unique: true }) eventId: string;
  @Prop({ required: true }) eventType: string;
  @Prop({ required: true }) couponCode: string;
  @Prop({ required: true }) orderId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true, min: 0 }) discountAmount: number;
}

export const ProcessedWebhookSchema = SchemaFactory.createForClass(ProcessedWebhook);