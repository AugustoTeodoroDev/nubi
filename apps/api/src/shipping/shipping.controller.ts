import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  Redirect,
  UseGuards,
} from '@nestjs/common';
import { CalculateShippingDto } from './dto/calculate-shipping.dto';
import { ShippingService } from './shipping.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { Roles } from '../clerk/roles.decorator';
import { RolesGuard } from '../clerk/roles.guard';

@Controller('shipping')
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Post('quote')
  calculate(@Body() dto: CalculateShippingDto) {
    return this.shippingService.calculate(dto);
  }

  @Post('melhor-envio/authorize')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  createAuthorizationUrl() {
    return this.shippingService.createAuthorizationUrl();
  }

  @Get('melhor-envio/callback')
  @Redirect()
  async completeAuthorization(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
  ): Promise<{ url: string; statusCode: number }> {
    if (error) {
      throw new BadRequestException(
        'A autorização do Melhor Envio foi recusada.',
      );
    }
    if (!code || !state) {
      throw new BadRequestException(
        'O retorno do Melhor Envio não contém os dados de autorização.',
      );
    }

    await this.shippingService.completeAuthorization(code, state);
    const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
    return {
      url: new URL('/admin?shipping=connected', webOrigin).toString(),
      statusCode: 302,
    };
  }

  @Get('melhor-envio/status')
  getMelhorEnvioStatus() {
    return this.shippingService.getMelhorEnvioStatus();
  }
}
