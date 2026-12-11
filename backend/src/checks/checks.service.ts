import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Check, CheckStatus, PaymentMethod } from '../entities/check.entity.js';
import { CheckItem } from '../entities/check-item.entity.js';
import { Dish, DishStatus } from '../entities/dish.entity.js';
import { RecipeItem } from '../entities/recipe-item.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import { StockMovement, StockMovementType } from '../entities/stock-movement.entity.js';
import { RestaurantTable, TableStatus } from '../entities/table.entity.js';
import { Notification, NotificationType } from '../entities/notification.entity.js';
import type { OpenCheckDto, AddItemsDto, PayCheckDto } from './dto/checks.dto.js';

@Injectable()
export class ChecksService {
  constructor(
    @InjectRepository(Check)
    private readonly checksRepo: Repository<Check>,
    @InjectRepository(CheckItem)
    private readonly checkItemsRepo: Repository<CheckItem>,
    @InjectRepository(Dish)
    private readonly dishesRepo: Repository<Dish>,
    @InjectRepository(RecipeItem)
    private readonly recipeItemsRepo: Repository<RecipeItem>,
    @InjectRepository(Ingredient)
    private readonly ingredientsRepo: Repository<Ingredient>,
    @InjectRepository(StockMovement)
    private readonly movementsRepo: Repository<StockMovement>,
    @InjectRepository(RestaurantTable)
    private readonly tablesRepo: Repository<RestaurantTable>,
    @InjectRepository(Notification)
    private readonly notificationsRepo: Repository<Notification>,
    private readonly dataSource: DataSource,
  ) {}

  async openCheck(waiterId: string, dto: OpenCheckDto) {
    const table = await this.tablesRepo.findOneBy({ id: dto.tableId });
    if (!table) throw new NotFoundException('Table not found');

    const existing = await this.checksRepo.findOne({
      where: { tableId: dto.tableId, status: CheckStatus.OPEN },
    });
    if (existing) {
      throw new BadRequestException('Table already has an open check');
    }

    await this.tablesRepo.update(dto.tableId, { status: TableStatus.OCCUPIED });

    const check = await this.checksRepo.save(
      this.checksRepo.create({ tableId: dto.tableId, waiterId }),
    );
    return this.findOne(check.id);
  }

  async addItems(checkId: string, dto: AddItemsDto) {
    const check = await this.checksRepo.findOneBy({ id: checkId });
    if (!check) throw new NotFoundException('Check not found');
    if (check.status !== CheckStatus.OPEN) {
      throw new BadRequestException('Check is already closed');
    }

    for (const item of dto.items) {
      const dish = await this.dishesRepo.findOneBy({ id: item.dishId });
      if (!dish) throw new NotFoundException(`Dish ${item.dishId} not found`);
      if (dish.status !== DishStatus.ACTIVE) {
        throw new BadRequestException(`Dish "${dish.name}" is not available`);
      }

      const stopListed = await this.isDishStopListed(item.dishId);
      if (stopListed) {
        throw new BadRequestException(
          `Dish "${dish.name}" is in stop-list (insufficient ingredients)`,
        );
      }

      await this.checkItemsRepo.save(
        this.checkItemsRepo.create({
          checkId,
          dishId: item.dishId,
          quantity: item.quantity,
          priceAtSale: dish.price,
        }),
      );
    }

    await this.recalcTotal(checkId);
    return this.findOne(checkId);
  }

  async removeItem(checkId: string, itemId: string) {
    const check = await this.checksRepo.findOneBy({ id: checkId });
    if (!check || check.status !== CheckStatus.OPEN) {
      throw new BadRequestException('Check not open');
    }

    const result = await this.checkItemsRepo.delete({ id: itemId, checkId });
    if (result.affected === 0) throw new NotFoundException('Item not found');

    await this.recalcTotal(checkId);
    return this.findOne(checkId);
  }

  async payCheck(checkId: string, dto: PayCheckDto) {
    const check = await this.checksRepo.findOne({
      where: { id: checkId },
      relations: { items: true },
    });
    if (!check) throw new NotFoundException('Check not found');
    if (check.status !== CheckStatus.OPEN) {
      throw new BadRequestException('Check is already paid');
    }

    await this.dataSource.transaction(async (manager) => {
      for (const item of check.items) {
        const recipeItems = await manager.find(RecipeItem, {
          where: { dishId: item.dishId },
        });

        for (const ri of recipeItems) {
          const writeoffQty = parseFloat(ri.weightNet) * item.quantity;

          await manager.save(StockMovement, {
            ingredientId: ri.ingredientId,
            quantity: String(writeoffQty),
            type: StockMovementType.SALE_WRITEOFF,
            checkId,
          });

          await manager
            .createQueryBuilder()
            .update(Ingredient)
            .set({
              currentStock: () =>
                `GREATEST(0, "currentStock"::numeric - ${writeoffQty})`,
            })
            .where('id = :id', { id: ri.ingredientId })
            .execute();
        }
      }

      await manager.update(Check, checkId, {
        status: CheckStatus.PAID,
        paymentMethod: dto.paymentMethod,
        closedAt: new Date(),
      });

      await manager.update(RestaurantTable, check.tableId, {
        status: TableStatus.FREE,
      });
    });

    for (const item of check.items) {
      const recipeItems = await this.recipeItemsRepo.find({
        where: { dishId: item.dishId },
      });
      for (const ri of recipeItems) {
        await this.checkLowStock(ri.ingredientId);
      }
    }

    return this.findOne(checkId);
  }

  async cancelCheck(checkId: string) {
    const check = await this.checksRepo.findOneBy({ id: checkId });
    if (!check) throw new NotFoundException('Check not found');
    if (check.status !== CheckStatus.OPEN) {
      throw new BadRequestException('Only open checks can be cancelled');
    }

    await this.checkItemsRepo.delete({ checkId });
    await this.checksRepo.delete(checkId);
    await this.tablesRepo.update(check.tableId, { status: TableStatus.FREE });

    return { cancelled: true };
  }

  async findOne(id: string) {
    const check = await this.checksRepo.findOne({
      where: { id },
      relations: { items: { dish: true }, table: true, waiter: true },
    });
    if (!check) throw new NotFoundException('Check not found');
    return check;
  }

  findAll(status?: CheckStatus) {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    return this.checksRepo.find({
      where,
      relations: { items: { dish: true }, table: true, waiter: true },
      order: { openedAt: 'DESC' },
    });
  }

  findByWaiter(waiterId: string, status?: CheckStatus) {
    const where: Record<string, unknown> = { waiterId };
    if (status) where.status = status;
    return this.checksRepo.find({
      where,
      relations: { items: { dish: true }, table: true },
      order: { openedAt: 'DESC' },
    });
  }


  async isDishStopListed(dishId: string): Promise<boolean> {
    const recipeItems = await this.recipeItemsRepo.find({
      where: { dishId },
      relations: { ingredient: true },
    });

    for (const ri of recipeItems) {
      const stock = parseFloat(ri.ingredient.currentStock);
      const needed = parseFloat(ri.weightNet);
      if (stock < needed) return true;
    }
    return false;
  }

  async getStopList() {
    const dishes = await this.dishesRepo.find({
      where: { status: DishStatus.ACTIVE },
      relations: { recipeItems: { ingredient: true } },
    });

    const stopList: { dishId: string; dishName: string; missingIngredients: string[] }[] = [];

    for (const dish of dishes) {
      const missing: string[] = [];
      for (const ri of dish.recipeItems) {
        const stock = parseFloat(ri.ingredient.currentStock);
        const needed = parseFloat(ri.weightNet);
        if (stock < needed) {
          missing.push(
            `${ri.ingredient.name}: need ${needed}, have ${stock} ${ri.ingredient.unit}`,
          );
        }
      }
      if (missing.length) {
        stopList.push({ dishId: dish.id, dishName: dish.name, missingIngredients: missing });
      }
    }

    return stopList;
  }


  private async recalcTotal(checkId: string) {
    const items = await this.checkItemsRepo.findBy({ checkId });
    const total = items.reduce(
      (sum, item) => sum + parseFloat(item.priceAtSale) * item.quantity,
      0,
    );
    await this.checksRepo.update(checkId, { total: total.toFixed(2) });
  }

  private async checkLowStock(ingredientId: string) {
    const ingredient = await this.ingredientsRepo.findOneBy({ id: ingredientId });
    if (!ingredient) return;
    const stock = parseFloat(ingredient.currentStock);
    const threshold = parseFloat(ingredient.minThreshold);

    if (stock <= threshold && threshold > 0) {
      const existing = await this.notificationsRepo.findOne({
        where: { ingredientId, type: NotificationType.LOW_STOCK, isRead: false },
      });
      if (!existing) {
        await this.notificationsRepo.save(
          this.notificationsRepo.create({
            type: NotificationType.LOW_STOCK,
            message: `Low stock: ${ingredient.name} — ${stock} ${ingredient.unit}`,
            ingredientId,
          }),
        );
      }
    }
  }
}
