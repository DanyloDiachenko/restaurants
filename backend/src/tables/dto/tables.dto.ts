import { IsNumber, IsOptional, IsEnum, Min } from 'class-validator';
import { TableStatus } from '../../entities/table.entity.js';

export class CreateTableDto {
  @IsNumber()
  @Min(1)
  number: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  capacity?: number;
}

export class UpdateTableDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  number?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  capacity?: number;

  @IsOptional()
  @IsEnum(TableStatus)
  status?: TableStatus;
}
