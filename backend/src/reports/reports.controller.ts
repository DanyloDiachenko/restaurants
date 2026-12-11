import { Controller, Get, Header, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../entities/user.entity.js';
import { ReportsService } from './reports.service.js';
import { ReportPeriodDto } from './dto/reports.dto.js';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
@Roles(UserRole.MANAGER)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('revenue')
  revenue(@Query() q: ReportPeriodDto) {
    return this.reportsService.revenueReport(q.from, q.to);
  }

  @Get('popular-dishes')
  popularDishes(@Query() q: ReportPeriodDto) {
    return this.reportsService.popularDishesReport(q.from, q.to);
  }

  @Get('food-cost')
  foodCost() {
    return this.reportsService.foodCostReport();
  }

  @Get('staff-performance')
  staffPerformance(@Query() q: ReportPeriodDto) {
    return this.reportsService.staffPerformanceReport(q.from, q.to);
  }

  @Get('inventory-value')
  inventoryValue() {
    return this.reportsService.inventoryValueReport();
  }

  @Get('export/revenue')
  async exportRevenue(@Query() q: ReportPeriodDto, @Res() res: Response) {
    const csv = await this.reportsService.exportRevenueCsv(q.from, q.to);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=revenue.csv');
    res.send(csv);
  }

  @Get('export/inventory')
  async exportInventory(@Res() res: Response) {
    const csv = await this.reportsService.exportInventoryCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=inventory.csv');
    res.send(csv);
  }

  @Get('export/revenue-pdf')
  async exportRevenuePdf(@Query() q: ReportPeriodDto, @Res() res: Response) {
    const buffer = await this.reportsService.exportRevenuePdf(q.from, q.to);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=revenue.pdf');
    res.send(buffer);
  }

  @Get('export/inventory-pdf')
  async exportInventoryPdf(@Res() res: Response) {
    const buffer = await this.reportsService.exportInventoryPdf();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=inventory.pdf');
    res.send(buffer);
  }
}
