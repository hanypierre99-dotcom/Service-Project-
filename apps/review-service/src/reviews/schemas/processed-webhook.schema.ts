import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, versionKey: false })
export class ProcessedWebhook {
  @Prop({ required: true, unique: true }) eventId: string;
  @Prop({ required: true }) eventType: string;
}

export const ProcessedWebhookSchema = SchemaFactory.createForClass(ProcessedWebhook);