import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AsaasClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(private readonly config: ConfigService) {
    this.baseUrl = this.config.getOrThrow<string>('ASAAS_BASE_URL');

    this.apiKey = this.config.getOrThrow<string>('ASAAS_API_KEY');
  }
}
