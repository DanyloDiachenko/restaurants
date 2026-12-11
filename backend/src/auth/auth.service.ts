import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import * as nodemailer from 'nodemailer';
import { User } from '../entities/user.entity.js';
import type { LoginDto, ForgotPasswordDto, ResetPasswordDto } from './dto/login.dto.js';

const MAX_FAILED_ATTEMPTS = 3;
const LOCK_DURATION_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly transporter: nodemailer.Transporter;

  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.config.get('SMTP_HOST', 'smtp.gmail.com'),
      port: this.config.get<number>('SMTP_PORT', 587),
      secure: false,
      auth: {
        user: this.config.get('SMTP_USER'),
        pass: this.config.get('SMTP_PASS'),
      },
    });
  }

  async login(dto: LoginDto) {
    let user: User | null = null;

    if (dto.pin) {
      const users = await this.usersRepo.find({ where: { isActive: true } });
      for (const u of users) {
        if (u.pinHash && (await bcrypt.compare(dto.pin, u.pinHash))) {
          user = u;
          break;
        }
      }
    } else if (dto.email && dto.password) {
      user = await this.usersRepo.findOne({ where: { email: dto.email, isActive: true } });
      if (user && !(await bcrypt.compare(dto.password, user.passwordHash))) {
        await this.handleFailedLogin(user);
        throw new UnauthorizedException('Invalid credentials');
      }
    } else {
      throw new BadRequestException('Provide email+password or pin');
    }

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      throw new ForbiddenException(
        `Account locked until ${user.lockedUntil.toISOString()}`,
      );
    }

    if (user.failedLoginAttempts > 0) {
      await this.usersRepo.update(user.id, {
        failedLoginAttempts: 0,
        lockedUntil: undefined as unknown as Date,
      });
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwtService.sign(payload),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.usersRepo.findOne({ where: { email: dto.email } });
    if (!user) {
      return { message: 'If account exists, reset instructions sent' };
    }

    const token = randomUUID();
    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.usersRepo.update(user.id, {
      resetToken: token,
      resetTokenExpiry: expiry,
    });

    const frontendUrl = this.config.get('FRONTEND_URL', 'http://localhost:3001');
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    try {
      await this.transporter.sendMail({
        from: this.config.get('SMTP_FROM', 'RestaurantOS <noreply@restaurant.com>'),
        to: user.email,
        subject: 'Відновлення паролю — RestaurantOS',
        html: `
          <h2>Відновлення паролю</h2>
          <p>Ви отримали цей лист, бо хтось запросив відновлення паролю для вашого акаунту.</p>
          <p><a href="${resetLink}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#fff;text-decoration:none;border-radius:8px;">Скинути пароль</a></p>
          <p>Або скопіюйте посилання: ${resetLink}</p>
          <p>Посилання дійсне 24 години.</p>
          <p>Якщо ви не запитували — просто проігноруйте цей лист.</p>
        `,
      });
    } catch (err) {
      this.logger.error('Failed to send reset email', err);
    }

    return { message: 'If account exists, reset instructions sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersRepo.findOne({
      where: { resetToken: dto.token },
    });

    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry.getTime() < Date.now()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);

    await this.usersRepo.update(user.id, {
      passwordHash,
      resetToken: undefined as unknown as string,
      resetTokenExpiry: undefined as unknown as Date,
      failedLoginAttempts: 0,
      lockedUntil: undefined as unknown as Date,
    });

    return { message: 'Password reset successfully' };
  }

  private async handleFailedLogin(user: User) {
    const attempts = user.failedLoginAttempts + 1;
    const update: Partial<User> = { failedLoginAttempts: attempts };

    if (attempts >= MAX_FAILED_ATTEMPTS) {
      update.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
    }

    await this.usersRepo.update(user.id, update);
  }
}
