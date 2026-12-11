import {
  Controller,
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
import { ShiftsService } from './shifts.service.js';
import { ShiftQueryDto } from './dto/shift.dto.js';

@ApiTags('Shifts')
@ApiBearerAuth()
@Controller('shifts')
export class ShiftsController {
  constructor(private readonly shiftsService: ShiftsService) {}

  @Post('start')
  startShift(@CurrentUser('id') userId: string) {
    return this.shiftsService.startShift(userId);
  }

  @Post('end')
  endShift(@CurrentUser('id') userId: string) {
    return this.shiftsService.endShift(userId);
  }

  @Get('my')
  myShifts(@CurrentUser('id') userId: string, @Query() query: ShiftQueryDto) {
    return this.shiftsService.findByUser(userId, query.from, query.to);
  }

  @Get('open')
  openShift(@CurrentUser('id') userId: string) {
    return this.shiftsService.getOpenShift(userId);
  }

  @Get()
  @Roles(UserRole.MANAGER)
  findAll(@Query() query: ShiftQueryDto) {
    return this.shiftsService.findAll(query.from, query.to);
  }

  @Get('user/:userId')
  @Roles(UserRole.MANAGER)
  findByUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: ShiftQueryDto,
  ) {
    return this.shiftsService.findByUser(userId, query.from, query.to);
  }
}
