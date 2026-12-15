import { Module } from '@nestjs/common';
import { ShippingController } from './shipping.controller';
import { MelhorEnvioProvider } from './providers/melhor-envio.provider';
import { ShippingService } from './shipping.service';
import { ClerkModule } from '../clerk/clerk.module';

@Module({
  providers: [ShippingService, MelhorEnvioProvider],
  controllers: [ShippingController],
})
export class ShippingModule {}
