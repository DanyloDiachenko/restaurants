import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RestaurantTable, TableStatus } from '../entities/table.entity.js';
import type { CreateTableDto, UpdateTableDto } from './dto/tables.dto.js';

@Injectable()
export class TablesService {
  constructor(
    @InjectRepository(RestaurantTable)
    private readonly tablesRepo: Repository<RestaurantTable>,
  ) {}

  findAll() {
    return this.tablesRepo.find({ order: { number: 'ASC' } });
  }

  async findOne(id: string) {
    const table = await this.tablesRepo.findOne({
      where: { id },
      relations: { checks: true },
    });
    if (!table) throw new NotFoundException('Table not found');
    return table;
  }

  create(dto: CreateTableDto) {
    return this.tablesRepo.save(
      this.tablesRepo.create({ number: dto.number, capacity: dto.capacity ?? 4 }),
    );
  }

  async update(id: string, dto: UpdateTableDto) {
    const update: Record<string, unknown> = {};
    if (dto.number !== undefined) update.number = dto.number;
    if (dto.capacity !== undefined) update.capacity = dto.capacity;
    if (dto.status !== undefined) update.status = dto.status;

    const result = await this.tablesRepo.update(id, update);
    if (result.affected === 0) throw new NotFoundException('Table not found');
    return this.tablesRepo.findOneBy({ id });
  }

  async remove(id: string) {
    const result = await this.tablesRepo.delete(id);
    if (result.affected === 0) throw new NotFoundException('Table not found');
    return { deleted: true };
  }

  async setStatus(id: string, status: TableStatus) {
    const result = await this.tablesRepo.update(id, { status });
    if (result.affected === 0) throw new NotFoundException('Table not found');
    return this.tablesRepo.findOneBy({ id });
  }
}
