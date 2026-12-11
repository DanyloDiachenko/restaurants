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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { UserRole } from '../entities/user.entity.js';
import { MenuService } from './menu.service.js';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateDishDto,
  UpdateDishDto,
} from './dto/menu.dto.js';

@ApiTags('Menu')
@ApiBearerAuth()
@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}


  @Get('categories')
  findAllCategories() {
    return this.menuService.findAllCategories();
  }

  @Get('categories/:id')
  findOneCategory(@Param('id', ParseUUIDPipe) id: string) {
    return this.menuService.findOneCategory(id);
  }

  @Post('categories')
  @Roles(UserRole.MANAGER)
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.menuService.createCategory(dto);
  }

  @Patch('categories/:id')
  @Roles(UserRole.MANAGER)
  updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.menuService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @Roles(UserRole.MANAGER)
  removeCategory(@Param('id', ParseUUIDPipe) id: string) {
    return this.menuService.removeCategory(id);
  }


  @Get('dishes')
  findAllDishes(@Query('categoryId') categoryId?: string) {
    return this.menuService.findAllDishes(categoryId);
  }

  @Get('dishes/active')
  findActiveDishes(@Query('categoryId') categoryId?: string) {
    return this.menuService.findActiveDishes(categoryId);
  }

  @Get('dishes/:id')
  findOneDish(@Param('id', ParseUUIDPipe) id: string) {
    return this.menuService.findOneDish(id);
  }

  @Post('dishes')
  @Roles(UserRole.MANAGER)
  createDish(@Body() dto: CreateDishDto) {
    return this.menuService.createDish(dto);
  }

  @Patch('dishes/:id')
  @Roles(UserRole.MANAGER)
  updateDish(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDishDto,
  ) {
    return this.menuService.updateDish(id, dto);
  }

  @Delete('dishes/:id')
  @Roles(UserRole.MANAGER)
  removeDish(@Param('id', ParseUUIDPipe) id: string) {
    return this.menuService.removeDish(id);
  }

  @Post('dishes/recalc-food-costs')
  @Roles(UserRole.MANAGER)
  recalcAllFoodCosts() {
    return this.menuService.recalcAllFoodCosts();
  }
}
