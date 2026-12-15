import { Module } from '@nestjs/common';
import { AsaasService } from './asaas.service';
import { AsaasController } from './asaas.controller';
import { AsaasHttpClient } from './asaas.http.client';

@Module({
  providers: [AsaasService, AsaasHttpClient],
  controllers: [AsaasController],
  exports: [AsaasService, AsaasHttpClient],
})
export class AsaasModule {}
