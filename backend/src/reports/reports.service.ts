import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Check, CheckStatus } from '../entities/check.entity.js';
import { CheckItem } from '../entities/check-item.entity.js';
import { Dish } from '../entities/dish.entity.js';
import { Shift } from '../entities/shift.entity.js';
import { StockMovement } from '../entities/stock-movement.entity.js';
import { DataSource } from 'typeorm';
import PDFDocument from 'pdfkit';
import { existsSync } from 'fs';

const CYRILLIC_FONT = '/System/Library/Fonts/Supplemental/Arial.ttf';
const CYRILLIC_FONT_BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf';
const HAS_CYRILLIC = existsSync(CYRILLIC_FONT);

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Check)
    private readonly checksRepo: Repository<Check>,
    @InjectRepository(CheckItem)
    private readonly checkItemsRepo: Repository<CheckItem>,
    @InjectRepository(Dish)
    private readonly dishesRepo: Repository<Dish>,
    @InjectRepository(Shift)
    private readonly shiftsRepo: Repository<Shift>,
    @InjectRepository(StockMovement)
    private readonly movementsRepo: Repository<StockMovement>,
    private readonly dataSource: DataSource,
  ) {}

  async revenueReport(from?: string, to?: string) {
    const qb = this.checksRepo
      .createQueryBuilder('c')
      .where('c.status = :status', { status: CheckStatus.PAID });

    if (from) qb.andWhere('c.closedAt >= :from', { from });
    if (to) qb.andWhere('c.closedAt <= :to', { to });

    const result = await qb
      .select('SUM(c.total::numeric)', 'totalRevenue')
      .addSelect('COUNT(c.id)', 'totalChecks')
      .addSelect('AVG(c.total::numeric)', 'avgCheck')
      .getRawOne();

    const byPaymentMethod = await qb
      .select('c.paymentMethod', 'paymentMethod')
      .addSelect('SUM(c.total::numeric)', 'total')
      .addSelect('COUNT(c.id)', 'count')
      .groupBy('c.paymentMethod')
      .getRawMany();

    return {
      totalRevenue: parseFloat(result.totalRevenue || '0'),
      totalChecks: parseInt(result.totalChecks || '0', 10),
      avgCheck: parseFloat(parseFloat(result.avgCheck || '0').toFixed(2)),
      byPaymentMethod,
    };
  }

  async popularDishesReport(from?: string, to?: string, limit = 20) {
    const qb = this.checkItemsRepo
      .createQueryBuilder('ci')
      .innerJoin('ci.dish', 'd')
      .innerJoin('ci.check', 'c')
      .where('c.status = :status', { status: CheckStatus.PAID });

    if (from) qb.andWhere('c.closedAt >= :from', { from });
    if (to) qb.andWhere('c.closedAt <= :to', { to });

    return qb
      .select('d.id', 'dishId')
      .addSelect('d.name', 'dishName')
      .addSelect('SUM(ci.quantity)', 'totalQuantity')
      .addSelect('SUM(ci.quantity * ci."priceAtSale"::numeric)', 'totalRevenue')
      .groupBy('d.id')
      .addGroupBy('d.name')
      .orderBy('"totalQuantity"', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  async foodCostReport() {
    const dishes = await this.dishesRepo.find({
      select: {
        id: true,
        name: true,
        price: true,
        foodCost: true,
        foodCostPct: true,
        status: true,
      },
      order: { foodCostPct: 'DESC' },
    });

    const avgFoodCostPct =
      dishes.length > 0
        ? dishes.reduce((sum, d) => sum + parseFloat(d.foodCostPct), 0) / dishes.length
        : 0;

    return { avgFoodCostPct: parseFloat(avgFoodCostPct.toFixed(2)), dishes };
  }

  async staffPerformanceReport(from?: string, to?: string) {
    const qb = this.checksRepo
      .createQueryBuilder('c')
      .innerJoin('c.waiter', 'w')
      .where('c.status = :status', { status: CheckStatus.PAID });

    if (from) qb.andWhere('c.closedAt >= :from', { from });
    if (to) qb.andWhere('c.closedAt <= :to', { to });

    return qb
      .select('w.id', 'waiterId')
      .addSelect('w.name', 'waiterName')
      .addSelect('COUNT(c.id)', 'checksCount')
      .addSelect('SUM(c.total::numeric)', 'totalRevenue')
      .addSelect('AVG(c.total::numeric)', 'avgCheck')
      .groupBy('w.id')
      .addGroupBy('w.name')
      .orderBy('"totalRevenue"', 'DESC')
      .getRawMany();
  }

  async inventoryValueReport() {
    const result = await this.dataSource.query(`
      SELECT
        i.id,
        i.name,
        i.unit,
        i."currentStock"::numeric as stock,
        i."pricePerUnit"::numeric as price_per_unit,
        (i."currentStock"::numeric * i."pricePerUnit"::numeric) as value
      FROM ingredients i
      ORDER BY value DESC
    `);

    const totalValue = result.reduce(
      (sum: number, r: any) => sum + parseFloat(r.value || '0'),
      0,
    );

    return { totalValue: parseFloat(totalValue.toFixed(2)), items: result };
  }


  async exportRevenueCsv(from?: string, to?: string) {
    const qb = this.checksRepo
      .createQueryBuilder('c')
      .innerJoin('c.waiter', 'w')
      .innerJoin('c.table', 't')
      .where('c.status = :status', { status: CheckStatus.PAID });

    if (from) qb.andWhere('c.closedAt >= :from', { from });
    if (to) qb.andWhere('c.closedAt <= :to', { to });

    const checks = await qb
      .select([
        'c.id as id',
        't.number as table_number',
        'w.name as waiter',
        'c.total as total',
        'c."paymentMethod" as payment_method',
        'c."openedAt" as opened_at',
        'c."closedAt" as closed_at',
      ])
      .orderBy('c."closedAt"', 'DESC')
      .getRawMany();

    const header = 'id,table_number,waiter,total,payment_method,opened_at,closed_at';
    const rows = checks.map(
      (c) =>
        `${c.id},${c.table_number},"${c.waiter}",${c.total},${c.payment_method},${c.opened_at},${c.closed_at}`,
    );
    return [header, ...rows].join('\n');
  }

  async exportInventoryCsv() {
    const result = await this.dataSource.query(`
      SELECT
        i.name,
        i.unit,
        i."currentStock" as stock,
        i."minThreshold" as min_threshold,
        i."pricePerUnit" as price_per_unit,
        s.name as supplier
      FROM ingredients i
      LEFT JOIN suppliers s ON i."supplierId" = s.id
      ORDER BY i.name
    `);

    const header = 'name,unit,stock,min_threshold,price_per_unit,supplier';
    const rows = result.map(
      (r: any) =>
        `"${r.name}",${r.unit},${r.stock},${r.min_threshold},${r.price_per_unit},"${r.supplier || ''}"`,
    );
    return [header, ...rows].join('\n');
  }

  async exportRevenuePdf(from?: string, to?: string): Promise<Buffer> {
    const revenue = await this.revenueReport(from, to);
    const checks = await this.getChecksForExport(from, to);

    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      if (HAS_CYRILLIC) {
        doc.registerFont('Main', CYRILLIC_FONT);
        doc.registerFont('Main-Bold', CYRILLIC_FONT_BOLD);
        doc.font('Main-Bold');
      }

      doc.fontSize(18).text('Звіт по виручці', { align: 'center' });
      if (HAS_CYRILLIC) doc.font('Main');
      doc.moveDown(0.5);
      if (from || to) doc.fontSize(10).text(`Період: ${from || '...'} — ${to || '...'}`, { align: 'center' });
      doc.moveDown();

      doc.fontSize(12);
      doc.text(`Загальна виручка: ${parseFloat(String(revenue.totalRevenue)).toFixed(2)} грн`);
      doc.text(`Кількість чеків: ${revenue.totalChecks}`);
      doc.text(`Середній чек: ${parseFloat(String(revenue.avgCheck)).toFixed(2)} грн`);
      doc.moveDown();

      if (checks.length > 0) {
        doc.fontSize(10);
        const colX = [40, 100, 200, 320, 420];
        if (HAS_CYRILLIC) doc.font('Main-Bold'); else doc.font('Helvetica-Bold');
        doc.text('ID', colX[0], doc.y);
        doc.text('Стіл', colX[1], doc.y - 12);
        doc.text('Офіціант', colX[2], doc.y - 12);
        doc.text('Сума', colX[3], doc.y - 12);
        doc.text('Оплата', colX[4], doc.y - 12);
        if (HAS_CYRILLIC) doc.font('Main'); else doc.font('Helvetica');
        doc.moveDown(0.5);

        for (const c of checks.slice(0, 50)) {
          if (doc.y > 750) { doc.addPage(); }
          doc.text(String(c.id), colX[0], doc.y);
          doc.text(String(c.table_number), colX[1], doc.y - 12);
          doc.text(c.waiter, colX[2], doc.y - 12);
          doc.text(parseFloat(String(c.total)).toFixed(2), colX[3], doc.y - 12);
          doc.text(c.payment_method || '-', colX[4], doc.y - 12);
          doc.moveDown(0.3);
        }
      }

      doc.end();
    });
  }

  async exportInventoryPdf(): Promise<Buffer> {
    const inv = await this.inventoryValueReport();

    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      if (HAS_CYRILLIC) {
        doc.registerFont('Main', CYRILLIC_FONT);
        doc.registerFont('Main-Bold', CYRILLIC_FONT_BOLD);
        doc.font('Main-Bold');
      }

      doc.fontSize(18).text('Звіт по залишках на складі', { align: 'center' });
      if (HAS_CYRILLIC) doc.font('Main');
      doc.moveDown();
      doc.fontSize(12).text(`Загальна вартість: ${parseFloat(String(inv.totalValue)).toFixed(2)} грн`);
      doc.moveDown();

      doc.fontSize(10);
      const colX = [40, 200, 300, 400];
      if (HAS_CYRILLIC) doc.font('Main-Bold'); else doc.font('Helvetica-Bold');
      doc.text('Інгредієнт', colX[0], doc.y);
      doc.text('Залишок', colX[1], doc.y - 12);
      doc.text('Ціна/од', colX[2], doc.y - 12);
      doc.text('Вартість', colX[3], doc.y - 12);
      if (HAS_CYRILLIC) doc.font('Main'); else doc.font('Helvetica');
      doc.moveDown(0.5);

      for (const item of inv.items) {
        if (doc.y > 750) doc.addPage();
        doc.text(item.name, colX[0], doc.y);
        doc.text(parseFloat(String(item.stock)).toFixed(2), colX[1], doc.y - 12);
        doc.text(parseFloat(String(item.price_per_unit)).toFixed(2), colX[2], doc.y - 12);
        doc.text(parseFloat(String(item.value)).toFixed(2), colX[3], doc.y - 12);
        doc.moveDown(0.3);
      }

      doc.end();
    });
  }

  private async getChecksForExport(from?: string, to?: string) {
    const qb = this.checksRepo
      .createQueryBuilder('c')
      .innerJoin('c.waiter', 'w')
      .innerJoin('c.table', 't')
      .where('c.status = :status', { status: CheckStatus.PAID });

    if (from) qb.andWhere('c.closedAt >= :from', { from });
    if (to) qb.andWhere('c.closedAt <= :to', { to });

    return qb
      .select([
        'c.id as id',
        't.number as table_number',
        'w.name as waiter',
        'c.total as total',
        'c."paymentMethod" as payment_method',
      ])
      .orderBy('c."closedAt"', 'DESC')
      .getRawMany();
  }
}
