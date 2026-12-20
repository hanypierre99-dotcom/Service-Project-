import { IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateReviewDto {
  @IsString() @MinLength(1) @MaxLength(100) restaurantId: string;
  @IsString() @MinLength(1) @MaxLength(100) orderId: string;
  @IsInt() @Min(1) @Max(5) rating: number;
  @IsString() @MinLength(1) @MaxLength(2000) comment: string;
}