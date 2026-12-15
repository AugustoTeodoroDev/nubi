import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { UsersModule } from './users/users.module';
import { FavoritesModule } from './favorites/favorites.module';
import { ShippingModule } from './shipping/shipping.module';
import { AsaasModule } from './asaas/asaas.module';
import { ClerkModule } from './clerk/clerk.module';
import { MelhorEnvioModule } from './melhor-envio/melhor-envio.module';
import { CarouselModule } from './carousel/carousel.module';
import { StorageModule } from './storage/storage.module';
import { ConfigModule } from './config/config.module';

@Module({
  imports: [
    PrismaModule,
    ProductsModule,
    OrdersModule,
    PaymentsModule,
    UsersModule,
    FavoritesModule,
    ShippingModule,
    AsaasModule,
    ClerkModule,
    MelhorEnvioModule,
    ConfigModule,
    CarouselModule,
    StorageModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
