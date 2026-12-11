import {
  IsUUID,
  IsNumber,
  IsEnum,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '../../entities/check.entity.js';

export class CheckItemDto {
  @IsUUID()
  dishId: string;

  @IsNumber()
  @Min(1)
  quantity: number;
}

export class OpenCheckDto {
  @IsUUID()
  tableId: string;
}

export class AddItemsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CheckItemDto)
  items: CheckItemDto[];
}

export class PayCheckDto {
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;
}
