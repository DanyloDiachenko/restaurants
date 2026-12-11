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
import { CheckStatus } from '../entities/check.entity.js';
import { ChecksService } from './checks.service.js';
import { OpenCheckDto, AddItemsDto, PayCheckDto } from './dto/checks.dto.js';

@ApiTags('Checks (POS)')
@ApiBearerAuth()
@Controller('checks')
export class ChecksController {
  constructor(private readonly checksService: ChecksService) {}

  @Post()
  openCheck(@CurrentUser('id') waiterId: string, @Body() dto: OpenCheckDto) {
    return this.checksService.openCheck(waiterId, dto);
  }

  @Post(':id/items')
  addItems(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddItemsDto,
  ) {
    return this.checksService.addItems(id, dto);
  }

  @Delete(':id/items/:itemId')
  removeItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return this.checksService.removeItem(id, itemId);
  }

  @Post(':id/pay')
  payCheck(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PayCheckDto,
  ) {
    return this.checksService.payCheck(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.MANAGER)
  cancelCheck(@Param('id', ParseUUIDPipe) id: string) {
    return this.checksService.cancelCheck(id);
  }

  @Get('my')
  myChecks(
    @CurrentUser('id') waiterId: string,
    @Query('status') status?: CheckStatus,
  ) {
    return this.checksService.findByWaiter(waiterId, status);
  }

  @Get('stop-list')
  getStopList() {
    return this.checksService.getStopList();
  }

  @Get()
  @Roles(UserRole.MANAGER)
  findAll(@Query('status') status?: CheckStatus) {
    return this.checksService.findAll(status);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.checksService.findOne(id);
  }
}
