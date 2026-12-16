import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../../generated/prisma/client';
import { CreateAsaasPaymentDto } from './dto/create-as-payment.dto';
import { AsaasWebhookDto } from './dto/asaas-webhook.dto';
import { AsaasService } from './asaas.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { AsaasWebhookGuard } from './asaas-webhook.guard';

type AuthenticatedRequest = Request & { user: User };

@Controller('asaas')
export class AsaasController {
  constructor(private readonly asaasService: AsaasService) {}

  @Post('payment')
  @UseGuards(ClerkAuthGuard)
  createPixPayment(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateAsaasPaymentDto,
  ) {
    return this.asaasService.createPixPayment(dto, request.user.id);
  }

  @Get('payment/:orderId')
  @UseGuards(ClerkAuthGuard)
  getPaymentByOrder(
    @Req() request: AuthenticatedRequest,
    @Param('orderId') orderId: string,
  ) {
    return this.asaasService.getPaymentByOrder(orderId, request.user.id);
  }

  @Post('webhook')
  @UseGuards(AsaasWebhookGuard)
  async webhook(@Body() dto: AsaasWebhookDto) {
    return this.asaasService.processWebhook(dto);
  }
}
