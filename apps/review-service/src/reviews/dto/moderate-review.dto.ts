import { IsIn } from 'class-validator';

export class ModerateReviewDto {
  @IsIn(['published', 'hidden']) status: 'published' | 'hidden';
}