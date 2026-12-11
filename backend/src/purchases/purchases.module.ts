import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PurchaseOrder } from '../entities/purchase-order.entity.js';
import { PurchaseItem } from '../entities/purchase-item.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import { StockMovement } from '../entities/stock-movement.entity.js';
import { PurchasesController } from './purchases.controller.js';
import { PurchasesService } from './purchases.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PurchaseOrder, PurchaseItem, Ingredient, StockMovement]),
  ],
  controllers: [PurchasesController],
  providers: [PurchasesService],
  exports: [PurchasesService],
})
export class PurchasesModule {}
