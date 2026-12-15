import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CreateAsaasPaymentDto } from './dto/create-as-payment.dto';
import { AsaasWebhookDto } from './dto/asaas-webhook.dto';
import { AsaasService } from './asaas.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';

@Controller('asaas')
export class AsaasController {
  constructor(private readonly asaasService: AsaasService) {}

  @Post('payment')
  @UseGuards(ClerkAuthGuard)
  createPixPayment(
    @Req() request: { authUserId: string },
    @Body() dto: CreateAsaasPaymentDto,
  ) {
    return this.asaasService.createPixPayment(dto, request.authUserId);
  }

  @Get('payment/:orderId')
  @UseGuards(ClerkAuthGuard)
  getPaymentByOrder(
    @Req() request: { authUserId: string },
    @Param('orderId') orderId: string,
  ) {
    return this.asaasService.getPaymentByOrder(orderId, request.authUserId);
  }

  @Post('webhook')
  async webhook(@Body() dto: AsaasWebhookDto) {
    return this.asaasService.processWebhook(dto);
  }
}
