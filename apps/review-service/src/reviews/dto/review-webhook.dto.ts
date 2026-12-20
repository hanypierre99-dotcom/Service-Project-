import { Type } from 'class-transformer';
import { IsIn, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

class ReviewWebhookDataDto {
  @IsString() @MinLength(1) @MaxLength(100) orderId: string;
  @IsString() @MinLength(1) @MaxLength(100) userId: string;
  @IsString() @MinLength(1) @MaxLength(100) restaurantId: string;
}

export class ReviewWebhookDto {
  @IsString() @MinLength(1) @MaxLength(150) eventId: string;
  @IsIn(['order.completed', 'delivery.completed']) eventType: 'order.completed' | 'delivery.completed';
  @ValidateNested() @Type(() => ReviewWebhookDataDto) data: ReviewWebhookDataDto;
}