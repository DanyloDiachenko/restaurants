import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Check } from '../entities/check.entity.js';
import { CheckItem } from '../entities/check-item.entity.js';
import { Dish } from '../entities/dish.entity.js';
import { RecipeItem } from '../entities/recipe-item.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import { StockMovement } from '../entities/stock-movement.entity.js';
import { RestaurantTable } from '../entities/table.entity.js';
import { Notification } from '../entities/notification.entity.js';
import { ChecksController } from './checks.controller.js';
import { ChecksService } from './checks.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Check, CheckItem, Dish, RecipeItem,
      Ingredient, StockMovement, RestaurantTable, Notification,
    ]),
  ],
  controllers: [ChecksController],
  providers: [ChecksService],
  exports: [ChecksService],
})
export class ChecksModule {}
