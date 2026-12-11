import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../entities/category.entity.js';
import { Dish } from '../entities/dish.entity.js';
import { RecipeItem } from '../entities/recipe-item.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import { MenuController } from './menu.controller.js';
import { MenuService } from './menu.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Dish, RecipeItem, Ingredient])],
  controllers: [MenuController],
  providers: [MenuService],
  exports: [MenuService],
})
export class MenuModule {}
