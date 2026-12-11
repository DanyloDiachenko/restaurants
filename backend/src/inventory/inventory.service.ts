import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { Supplier } from '../entities/supplier.entity.js';
import { Ingredient } from '../entities/ingredient.entity.js';
import { StockMovement, StockMovementType } from '../entities/stock-movement.entity.js';
import { Notification, NotificationType } from '../entities/notification.entity.js';
import type {
  CreateSupplierDto,
  UpdateSupplierDto,
  CreateIngredientDto,
  UpdateIngredientDto,
  CreateStockMovementDto,
} from './dto/inventory.dto.js';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Supplier)
    private readonly suppliersRepo: Repository<Supplier>,
    @InjectRepository(Ingredient)
    private readonly ingredientsRepo: Repository<Ingredient>,
    @InjectRepository(StockMovement)
    private readonly movementsRepo: Repository<StockMovement>,
    @InjectRepository(Notification)
    private readonly notificationsRepo: Repository<Notification>,
  ) {}

  // --- Suppliers ---

  findAllSuppliers() {
    return this.suppliersRepo.find({ order: { name: 'ASC' } });
  }

  async findOneSupplier(id: string) {
    const s = await this.suppliersRepo.findOne({
      where: { id },
      relations: { ingredients: true },
    });
    if (!s) throw new NotFoundException('Supplier not found');
    return s;
  }

  createSupplier(dto: CreateSupplierDto) {
    return this.suppliersRepo.save(this.suppliersRepo.create(dto));
  }

  async updateSupplier(id: string, dto: UpdateSupplierDto) {
    const result = await this.suppliersRepo.update(id, dto);
    if (result.affected === 0) throw new NotFoundException('Supplier not found');
    return this.suppliersRepo.findOneBy({ id });
  }

  async removeSupplier(id: string) {
    const result = await this.suppliersRepo.delete(id);
    if (result.affected === 0) throw new NotFoundException('Supplier not found');
    return { deleted: true };
  }

  // --- Ingredients ---

  findAllIngredients() {
    return this.ingredientsRepo.find({
      relations: { supplier: true },
      order: { name: 'ASC' },
    });
  }

  async findOneIngredient(id: string) {
    const i = await this.ingredientsRepo.findOne({
      where: { id },
      relations: { supplier: true },
    });
    if (!i) throw new NotFoundException('Ingredient not found');
    return i;
  }

  createIngredient(dto: CreateIngredientDto) {
    const entity = this.ingredientsRepo.create({
      name: dto.name,
      unit: dto.unit,
      pricePerUnit: String(dto.pricePerUnit),
      currentStock: dto.currentStock !== undefined ? String(dto.currentStock) : '0',
      minThreshold: dto.minThreshold !== undefined ? String(dto.minThreshold) : '0',
      supplierId: dto.supplierId,
    });
    return this.ingredientsRepo.save(entity);
  }

  async updateIngredient(id: string, dto: UpdateIngredientDto) {
    const update: Record<string, unknown> = {};
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.unit !== undefined) update.unit = dto.unit;
    if (dto.pricePerUnit !== undefined) update.pricePerUnit = String(dto.pricePerUnit);
    if (dto.currentStock !== undefined) update.currentStock = String(dto.currentStock);
    if (dto.minThreshold !== undefined) update.minThreshold = String(dto.minThreshold);
    if (dto.supplierId !== undefined) update.supplierId = dto.supplierId;

    const result = await this.ingredientsRepo.update(id, update);
    if (result.affected === 0) throw new NotFoundException('Ingredient not found');
    return this.findOneIngredient(id);
  }

  async removeIngredient(id: string) {
    const result = await this.ingredientsRepo.delete(id);
    if (result.affected === 0) throw new NotFoundException('Ingredient not found');
    return { deleted: true };
  }

  // --- Stock Movements ---

  async createMovement(dto: CreateStockMovementDto) {
    const ingredient = await this.ingredientsRepo.findOneBy({ id: dto.ingredientId });
    if (!ingredient) throw new NotFoundException('Ingredient not found');

    const movement = await this.movementsRepo.save(
      this.movementsRepo.create({
        ingredientId: dto.ingredientId,
        quantity: String(dto.quantity),
        type: dto.type,
      }),
    );

    let currentStock = parseFloat(ingredient.currentStock);
    if (dto.type === StockMovementType.PURCHASE) {
      currentStock += dto.quantity;
    } else {
      currentStock -= dto.quantity;
    }
    await this.ingredientsRepo.update(dto.ingredientId, {
      currentStock: String(Math.max(0, currentStock)),
    });

    await this.checkLowStock(dto.ingredientId);

    return movement;
  }

  findMovements(ingredientId?: string) {
    const where: Record<string, unknown> = {};
    if (ingredientId) where.ingredientId = ingredientId;
    return this.movementsRepo.find({
      where,
      relations: { ingredient: true },
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  // --- Low Stock Alerts ---

  async checkLowStock(ingredientId: string) {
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
            message: `Low stock: ${ingredient.name} — ${stock} ${ingredient.unit} (threshold: ${threshold})`,
            ingredientId,
          }),
        );
      }
    }
  }

  async checkAllLowStock() {
    const ingredients = await this.ingredientsRepo.find();
    let alerts = 0;
    for (const ing of ingredients) {
      const stock = parseFloat(ing.currentStock);
      const threshold = parseFloat(ing.minThreshold);
      if (stock <= threshold && threshold > 0) {
        await this.checkLowStock(ing.id);
        alerts++;
      }
    }
    return { checked: ingredients.length, alerts };
  }

  findNotifications(unreadOnly = false) {
    const where: Record<string, unknown> = {};
    if (unreadOnly) where.isRead = false;
    return this.notificationsRepo.find({
      where,
      relations: { ingredient: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async markNotificationRead(id: string) {
    const result = await this.notificationsRepo.update(id, { isRead: true });
    if (result.affected === 0) throw new NotFoundException('Notification not found');
    return { success: true };
  }

  async markAllNotificationsRead() {
    await this.notificationsRepo.update({ isRead: false }, { isRead: true });
    return { success: true };
  }
}
