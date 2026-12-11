import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { StaffModule } from './staff/staff.module.js';
import { ShiftsModule } from './shifts/shifts.module.js';
import { MenuModule } from './menu/menu.module.js';
import { InventoryModule } from './inventory/inventory.module.js';
import { TablesModule } from './tables/tables.module.js';
import { ChecksModule } from './checks/checks.module.js';
import { PurchasesModule } from './purchases/purchases.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { User } from './entities/user.entity.js';
import { Shift } from './entities/shift.entity.js';
import { Category } from './entities/category.entity.js';
import { Supplier } from './entities/supplier.entity.js';
import { Ingredient } from './entities/ingredient.entity.js';
import { Dish } from './entities/dish.entity.js';
import { RecipeItem } from './entities/recipe-item.entity.js';
import { RestaurantTable } from './entities/table.entity.js';
import { Check } from './entities/check.entity.js';
import { CheckItem } from './entities/check-item.entity.js';
import { StockMovement } from './entities/stock-movement.entity.js';
import { PurchaseOrder } from './entities/purchase-order.entity.js';
import { PurchaseItem } from './entities/purchase-item.entity.js';
import { Notification } from './entities/notification.entity.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DATABASE_HOST', 'localhost'),
        port: config.get<number>('DATABASE_PORT', 5432),
        username: config.get('DATABASE_USER', 'postgres'),
        password: config.get('DATABASE_PASSWORD', 'postgres'),
        database: config.get('DATABASE_NAME', 'restaurant'),
        entities: [
          User, Shift, Category, Supplier, Ingredient, Dish, RecipeItem,
          RestaurantTable, Check, CheckItem, StockMovement,
          PurchaseOrder, PurchaseItem, Notification,
        ],
        synchronize: config.get('NODE_ENV') !== 'production',
      }),
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    AuthModule,
    StaffModule,
    ShiftsModule,
    MenuModule,
    InventoryModule,
    TablesModule,
    ChecksModule,
    PurchasesModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
