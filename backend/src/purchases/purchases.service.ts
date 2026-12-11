import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  PurchaseOrder,
  PurchaseOrderStatus,
} from '../entities/purchase-order.entity.js';
import { PurchaseItem } from '../entities/purchase-item.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import { StockMovement, StockMovementType } from '../entities/stock-movement.entity.js';
import type { CreatePurchaseOrderDto } from './dto/purchases.dto.js';

@Injectable()
export class PurchasesService {
  constructor(
    @InjectRepository(PurchaseOrder)
    private readonly ordersRepo: Repository<PurchaseOrder>,
    @InjectRepository(PurchaseItem)
    private readonly itemsRepo: Repository<PurchaseItem>,
    @InjectRepository(Ingredient)
    private readonly ingredientsRepo: Repository<Ingredient>,
    @InjectRepository(StockMovement)
    private readonly movementsRepo: Repository<StockMovement>,
    private readonly dataSource: DataSource,
  ) {}

  findAll(status?: PurchaseOrderStatus) {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    return this.ordersRepo.find({
      where,
      relations: { supplier: true, items: { ingredient: true }, createdBy: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const order = await this.ordersRepo.findOne({
      where: { id },
      relations: { supplier: true, items: { ingredient: true }, createdBy: true },
    });
    if (!order) throw new NotFoundException('Purchase order not found');
    return order;
  }

  async create(userId: string, dto: CreatePurchaseOrderDto) {
    const order = await this.ordersRepo.save(
      this.ordersRepo.create({
        supplierId: dto.supplierId,
        expectedDate: dto.expectedDate,
        createdById: userId,
      }),
    );

    const items = dto.items.map((item) =>
      this.itemsRepo.create({
        purchaseOrderId: order.id,
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
        price: String(item.price),
      }),
    );
    await this.itemsRepo.save(items);

    return this.findOne(order.id);
  }

  async markDelivered(id: string) {
    const order = await this.ordersRepo.findOne({
      where: { id },
      relations: { items: true },
    });
    if (!order) throw new NotFoundException('Purchase order not found');
    if (order.status === PurchaseOrderStatus.DELIVERED) {
      throw new BadRequestException('Order already delivered');
    }

    await this.dataSource.transaction(async (manager) => {
      for (const item of order.items) {
        const qty = parseFloat(item.quantity);

        await manager.save(StockMovement, {
          ingredientId: item.ingredientId,
          quantity: item.quantity,
          type: StockMovementType.PURCHASE,
        });

        await manager
          .createQueryBuilder()
          .update(Ingredient)
          .set({
            currentStock: () => `"currentStock"::numeric + ${qty}`,
          })
          .where('id = :id', { id: item.ingredientId })
          .execute();
      }

      await manager.update(PurchaseOrder, id, {
        status: PurchaseOrderStatus.DELIVERED,
      });
    });

    return this.findOne(id);
  }

  async remove(id: string) {
    const order = await this.ordersRepo.findOneBy({ id });
    if (!order) throw new NotFoundException('Purchase order not found');
    if (order.status === PurchaseOrderStatus.DELIVERED) {
      throw new BadRequestException('Cannot delete a delivered order');
    }
    await this.ordersRepo.delete(id);
    return { deleted: true };
  }
}
