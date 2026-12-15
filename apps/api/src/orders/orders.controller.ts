import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';

@Controller('orders')
@UseGuards(ClerkAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(@Req() request: { authUserId: string }, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(request.authUserId, dto);
  }

  @Get()
  findAll(@Req() request: { authUserId: string }) {
    return this.ordersService.findAll(request.authUserId);
  }

  @Get(':id')
  findOne(@Req() request: { authUserId: string }, @Param('id') id: string) {
    return this.ordersService.findOne(request.authUserId, id);
  }

  @Patch(':id')
  update(
    @Req() request: { authUserId: string },
    @Param('id') id: string,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.update(request.authUserId, id, dto);
  }

  @Delete(':id')
  cancel(@Req() request: { authUserId: string }, @Param('id') id: string) {
    return this.ordersService.cancel(request.authUserId, id);
  }
}
