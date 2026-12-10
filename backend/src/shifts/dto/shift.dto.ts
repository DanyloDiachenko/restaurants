import { IsOptional, IsDateString } from 'class-validator';

export class ShiftQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
