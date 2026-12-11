import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Check } from '../entities/check.entity.js';
import { CheckItem } from '../entities/check-item.entity.js';
import { Dish } from '../entities/dish.entity.js';
import { Shift } from '../entities/shift.entity.js';
import { StockMovement } from '../entities/stock-movement.entity.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Check, CheckItem, Dish, Shift, StockMovement]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
