import { Type } from 'class-transformer';
import { IsNumber, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class ValidateCouponDto {
  @IsString() @MinLength(2) @MaxLength(40) couponCode: string;
  @Type(() => Number) @IsNumber() @Min(0) orderAmount: number;
}