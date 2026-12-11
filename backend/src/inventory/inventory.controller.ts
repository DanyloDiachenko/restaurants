import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../entities/user.entity.js';
import { InventoryService } from './inventory.service.js';
import {
  CreateSupplierDto,
  UpdateSupplierDto,
  CreateIngredientDto,
  UpdateIngredientDto,
  CreateStockMovementDto,
} from './dto/inventory.dto.js';

@Controller('inventory')
@Roles(UserRole.MANAGER)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  // --- Suppliers ---

  @Get('suppliers')
  findAllSuppliers() {
    return this.inventoryService.findAllSuppliers();
  }

  @Get('suppliers/:id')
  findOneSupplier(@Param('id', ParseUUIDPipe) id: string) {
    return this.inventoryService.findOneSupplier(id);
  }

  @Post('suppliers')
  createSupplier(@Body() dto: CreateSupplierDto) {
    return this.inventoryService.createSupplier(dto);
  }

  @Patch('suppliers/:id')
  updateSupplier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSupplierDto,
  ) {
    return this.inventoryService.updateSupplier(id, dto);
  }

  @Delete('suppliers/:id')
  removeSupplier(@Param('id', ParseUUIDPipe) id: string) {
    return this.inventoryService.removeSupplier(id);
  }

  // --- Ingredients ---

  @Get('ingredients')
  findAllIngredients() {
    return this.inventoryService.findAllIngredients();
  }

  @Get('ingredients/:id')
  findOneIngredient(@Param('id', ParseUUIDPipe) id: string) {
    return this.inventoryService.findOneIngredient(id);
  }

  @Post('ingredients')
  createIngredient(@Body() dto: CreateIngredientDto) {
    return this.inventoryService.createIngredient(dto);
  }

  @Patch('ingredients/:id')
  updateIngredient(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIngredientDto,
  ) {
    return this.inventoryService.updateIngredient(id, dto);
  }

  @Delete('ingredients/:id')
  removeIngredient(@Param('id', ParseUUIDPipe) id: string) {
    return this.inventoryService.removeIngredient(id);
  }

  // --- Stock Movements ---

  @Post('movements')
  createMovement(@Body() dto: CreateStockMovementDto) {
    return this.inventoryService.createMovement(dto);
  }

  @Get('movements')
  findMovements(@Query('ingredientId') ingredientId?: string) {
    return this.inventoryService.findMovements(ingredientId);
  }

  // --- Notifications ---

  @Get('notifications')
  findNotifications(@Query('unreadOnly') unreadOnly?: string) {
    return this.inventoryService.findNotifications(unreadOnly === 'true');
  }

  @Patch('notifications/:id/read')
  markRead(@Param('id', ParseUUIDPipe) id: string) {
    return this.inventoryService.markNotificationRead(id);
  }

  @Post('notifications/read-all')
  markAllRead() {
    return this.inventoryService.markAllNotificationsRead();
  }

  @Post('check-low-stock')
  checkAllLowStock() {
    return this.inventoryService.checkAllLowStock();
  }
}
