import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Supplier } from '../entities/supplier.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import { StockMovement } from '../entities/stock-movement.entity.js';
import { Notification } from '../entities/notification.entity.js';
import { InventoryController } from './inventory.controller.js';
import { InventoryService } from './inventory.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Supplier, Ingredient, StockMovement, Notification]),
  ],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
