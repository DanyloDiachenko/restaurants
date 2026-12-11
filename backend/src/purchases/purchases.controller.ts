import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../entities/user.entity.js';
import { PurchaseOrderStatus } from '../entities/purchase-order.entity.js';
import { PurchasesService } from './purchases.service.js';
import { CreatePurchaseOrderDto } from './dto/purchases.dto.js';

@ApiTags('Purchases')
@ApiBearerAuth()
@Controller('purchases')
@Roles(UserRole.MANAGER)
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  findAll(@Query('status') status?: PurchaseOrderStatus) {
    return this.purchasesService.findAll(status);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchasesService.findOne(id);
  }

  @Post()
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePurchaseOrderDto,
  ) {
    return this.purchasesService.create(userId, dto);
  }

  @Post(':id/deliver')
  markDelivered(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchasesService.markDelivered(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchasesService.remove(id);
  }
}
