import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity.js';
import type { CreateStaffDto, UpdateStaffDto } from './dto/staff.dto.js';

@Injectable()
export class StaffService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async findAll() {
    return this.usersRepo.find({
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string) {
    const user = await this.usersRepo.findOne({
      where: { id },
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('Staff member not found');
    return user;
  }

  async create(dto: CreateStaffDto) {
    const existing = await this.usersRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const pinHash = dto.pin ? await bcrypt.hash(dto.pin, 10) : undefined;

    const user = this.usersRepo.create({
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      passwordHash,
      pinHash,
      role: dto.role,
    });

    const saved = await this.usersRepo.save(user);
    return { id: saved.id, name: saved.name, email: saved.email, role: saved.role };
  }

  async update(id: string, dto: UpdateStaffDto) {
    const update: Record<string, unknown> = {};

    if (dto.name !== undefined) update.name = dto.name;
    if (dto.email !== undefined) update.email = dto.email;
    if (dto.phone !== undefined) update.phone = dto.phone;
    if (dto.role !== undefined) update.role = dto.role;
    if (dto.isActive !== undefined) update.isActive = dto.isActive;
    if (dto.password) update.passwordHash = await bcrypt.hash(dto.password, 10);
    if (dto.pin) update.pinHash = await bcrypt.hash(dto.pin, 10);

    const result = await this.usersRepo.update(id, update);
    if (result.affected === 0) throw new NotFoundException('Staff member not found');

    return this.findOne(id);
  }

  async remove(id: string) {
    const result = await this.usersRepo.delete(id);
    if (result.affected === 0) throw new NotFoundException('Staff member not found');
    return { deleted: true };
  }
}
