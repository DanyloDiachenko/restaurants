import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../entities/category.entity.js';
import { Dish, DishStatus } from '../entities/dish.entity.js';
import { RecipeItem } from '../entities/recipe-item.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import type {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateDishDto,
  UpdateDishDto,
} from './dto/menu.dto.js';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Category)
    private readonly categoriesRepo: Repository<Category>,
    @InjectRepository(Dish)
    private readonly dishesRepo: Repository<Dish>,
    @InjectRepository(RecipeItem)
    private readonly recipeItemsRepo: Repository<RecipeItem>,
    @InjectRepository(Ingredient)
    private readonly ingredientsRepo: Repository<Ingredient>,
  ) {}

  // --- Categories ---

  findAllCategories() {
    return this.categoriesRepo.find({ order: { sortOrder: 'ASC', name: 'ASC' } });
  }

  async findOneCategory(id: string) {
    const cat = await this.categoriesRepo.findOne({
      where: { id },
      relations: { dishes: true },
    });
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  createCategory(dto: CreateCategoryDto) {
    return this.categoriesRepo.save(this.categoriesRepo.create(dto));
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    const result = await this.categoriesRepo.update(id, dto);
    if (result.affected === 0) throw new NotFoundException('Category not found');
    return this.categoriesRepo.findOneBy({ id });
  }

  async removeCategory(id: string) {
    const result = await this.categoriesRepo.delete(id);
    if (result.affected === 0) throw new NotFoundException('Category not found');
    return { deleted: true };
  }

  // --- Dishes ---

  findAllDishes(categoryId?: string) {
    const where: Record<string, unknown> = {};
    if (categoryId) where.categoryId = categoryId;
    return this.dishesRepo.find({
      where,
      relations: { category: true, recipeItems: { ingredient: true } },
      order: { name: 'ASC' },
    });
  }

  findActiveDishes(categoryId?: string) {
    const where: Record<string, unknown> = { status: DishStatus.ACTIVE };
    if (categoryId) where.categoryId = categoryId;
    return this.dishesRepo.find({
      where,
      relations: { category: true },
      order: { name: 'ASC' },
    });
  }

  async findOneDish(id: string) {
    const dish = await this.dishesRepo.findOne({
      where: { id },
      relations: { category: true, recipeItems: { ingredient: true } },
    });
    if (!dish) throw new NotFoundException('Dish not found');
    return dish;
  }

  async createDish(dto: CreateDishDto) {
    const dish = this.dishesRepo.create({
      name: dto.name,
      description: dto.description,
      categoryId: dto.categoryId,
      price: String(dto.price),
      prepTime: dto.prepTime,
      photoUrl: dto.photoUrl,
      status: dto.status,
    });

    const saved = await this.dishesRepo.save(dish);

    if (dto.recipeItems?.length) {
      await this.saveRecipeItems(saved.id, dto.recipeItems);
      await this.recalcFoodCost(saved.id);
    }

    return this.findOneDish(saved.id);
  }

  async updateDish(id: string, dto: UpdateDishDto) {
    const dish = await this.dishesRepo.findOneBy({ id });
    if (!dish) throw new NotFoundException('Dish not found');

    const update: Record<string, unknown> = {};
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.description !== undefined) update.description = dto.description;
    if (dto.categoryId !== undefined) update.categoryId = dto.categoryId;
    if (dto.price !== undefined) update.price = String(dto.price);
    if (dto.prepTime !== undefined) update.prepTime = dto.prepTime;
    if (dto.photoUrl !== undefined) update.photoUrl = dto.photoUrl;
    if (dto.status !== undefined) update.status = dto.status;

    if (Object.keys(update).length) {
      await this.dishesRepo.update(id, update);
    }

    if (dto.recipeItems) {
      await this.recipeItemsRepo.delete({ dishId: id });
      if (dto.recipeItems.length) {
        await this.saveRecipeItems(id, dto.recipeItems);
      }
      await this.recalcFoodCost(id);
    }

    return this.findOneDish(id);
  }

  async removeDish(id: string) {
    const result = await this.dishesRepo.delete(id);
    if (result.affected === 0) throw new NotFoundException('Dish not found');
    return { deleted: true };
  }

  // --- Food Cost ---

  async recalcFoodCost(dishId: string) {
    const items = await this.recipeItemsRepo.find({
      where: { dishId },
      relations: { ingredient: true },
    });

    const foodCost = items.reduce((sum, item) => {
      return sum + parseFloat(item.weightNet) * parseFloat(item.ingredient.pricePerUnit);
    }, 0);

    const dish = await this.dishesRepo.findOneBy({ id: dishId });
    if (!dish) return;

    const price = parseFloat(dish.price);
    const foodCostPct = price > 0 ? (foodCost / price) * 100 : 0;

    await this.dishesRepo.update(dishId, {
      foodCost: foodCost.toFixed(2),
      foodCostPct: foodCostPct.toFixed(2),
    });
  }

  async recalcAllFoodCosts() {
    const dishes = await this.dishesRepo.find();
    for (const dish of dishes) {
      await this.recalcFoodCost(dish.id);
    }
    return { recalculated: dishes.length };
  }

  private async saveRecipeItems(
    dishId: string,
    items: { ingredientId: string; weightGross: number; weightNet: number }[],
  ) {
    const entities = items.map((item) =>
      this.recipeItemsRepo.create({
        dishId,
        ingredientId: item.ingredientId,
        weightGross: String(item.weightGross),
        weightNet: String(item.weightNet),
      }),
    );
    await this.recipeItemsRepo.save(entities);
  }
}
