import { Type } from 'class-transformer';
import { IsIn, IsNumber, IsString, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

class PromotionRedeemedDataDto {
  @IsString() @MinLength(2) @MaxLength(40) couponCode: string;
  @IsString() @MinLength(1) @MaxLength(100) orderId: string;
  @IsString() @MinLength(1) @MaxLength(100) userId: string;
  @IsNumber() @Min(0) discountAmount: number;
}

export class PromotionWebhookDto {
  @IsString() @MinLength(1) @MaxLength(150) eventId: string;
  @IsIn(['promotion.redeemed']) eventType: 'promotion.redeemed';
  @ValidateNested() @Type(() => PromotionRedeemedDataDto) data: PromotionRedeemedDataDto;
}