import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, IsNull, Repository } from 'typeorm';
import { Shift } from '../entities/shift.entity.js';

@Injectable()
export class ShiftsService {
  constructor(
    @InjectRepository(Shift)
    private readonly shiftsRepo: Repository<Shift>,
  ) {}

  async startShift(userId: string) {
    const openShift = await this.shiftsRepo.findOne({
      where: { userId, endTime: IsNull() },
    });
    if (openShift) {
      throw new BadRequestException('You already have an open shift. Close it first.');
    }

    const now = new Date();
    const shift = this.shiftsRepo.create({
      userId,
      startTime: now,
      date: now.toISOString().split('T')[0],
    });
    return this.shiftsRepo.save(shift);
  }

  async endShift(userId: string) {
    const openShift = await this.shiftsRepo.findOne({
      where: { userId, endTime: IsNull() },
    });
    if (!openShift) {
      throw new NotFoundException('No open shift found');
    }

    await this.shiftsRepo.update(openShift.id, { endTime: new Date() });
    return this.shiftsRepo.findOne({ where: { id: openShift.id } });
  }

  async getOpenShift(userId: string) {
    return this.shiftsRepo.findOne({
      where: { userId, endTime: IsNull() },
    });
  }

  async findByUser(userId: string, from?: string, to?: string) {
    const where: Record<string, unknown> = { userId };
    if (from && to) {
      where.date = Between(from, to);
    }
    return this.shiftsRepo.find({ where, order: { startTime: 'DESC' } });
  }

  async findAll(from?: string, to?: string) {
    const where: Record<string, unknown> = {};
    if (from && to) {
      where.date = Between(from, to);
    }
    return this.shiftsRepo.find({
      where,
      relations: { user: true },
      order: { startTime: 'DESC' },
    });
  }
}
