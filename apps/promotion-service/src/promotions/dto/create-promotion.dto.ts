import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreatePromotionDto {
  @IsString() @MinLength(2) @MaxLength(40) couponCode: string;
  @IsString() @MinLength(1) @MaxLength(500) description: string;
  @IsIn(['percentage', 'fixed']) discountType: 'percentage' | 'fixed';
  @Type(() => Number) @IsNumber() @Min(0.01) discountValue: number;
  @Type(() => Number) @IsNumber() @Min(0) minimumOrderAmount: number;
  @IsDateString() expiresAt: string;
  @Type(() => Number) @IsInt() @Min(1) usageLimit: number;
  @IsOptional() @IsBoolean() active?: boolean;
}