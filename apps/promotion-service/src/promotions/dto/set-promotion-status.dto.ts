import { IsBoolean } from 'class-validator';

export class SetPromotionStatusDto {
  @IsBoolean() active: boolean;
}