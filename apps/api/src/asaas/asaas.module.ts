import { Module } from '@nestjs/common';
import { AsaasService } from './asaas.service';
import { AsaasController } from './asaas.controller';
import { AsaasHttpClient } from './asaas.http.client';
import { AsaasWebhookGuard } from './asaas-webhook.guard';

@Module({
  providers: [AsaasService, AsaasHttpClient, AsaasWebhookGuard],
  controllers: [AsaasController],
  exports: [AsaasService, AsaasHttpClient],
})
export class AsaasModule {}
