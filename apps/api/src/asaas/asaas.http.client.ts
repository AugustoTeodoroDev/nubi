import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface AsaasPaymentRequest {
  billingType: 'PIX';
  value: number;
  dueDate: string;
  description?: string;
  externalReference?: string;
}

interface AsaasPaymentResponse {
  id: string;
  externalReference: string | null;
  status: string;
  value: number;
  dueDate: string | null;
  invoiceUrl: string | null;
  bankSlipUrl: string | null;
  pixQrCode: string | null;
  pixQrCodeBase64: string | null;
  pixCopyAndPaste: string | null;
}

@Injectable()
export class AsaasHttpClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.getOrThrow<string>('ASAAS_API_KEY');
    this.baseUrl = this.config.get<string>('ASAAS_BASE_URL') ?? 'https://sandbox.asaas.com/api/v3';
  }

  private headers(): Record<string, string> {
    return {
      access_token: this.apiKey,
      'Content-Type': 'application/json',
    };
  }

  async createPayment(
    data: AsaasPaymentRequest,
  ): Promise<AsaasPaymentResponse> {
    const response = await fetch(`${this.baseUrl}/payments`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new ServiceUnavailableException(
        `Erro ao criar cobrança na Asaas (HTTP ${response.status}): ${errorBody}`,
      );
    }

    return (await response.json()) as AsaasPaymentResponse;
  }

  async getPayment(paymentId: string): Promise<AsaasPaymentResponse> {
    const response = await fetch(`${this.baseUrl}/payments/${paymentId}`, {
      method: 'GET',
      headers: this.headers(),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new ServiceUnavailableException(
        `Erro ao consultar cobrança na Asaas (HTTP ${response.status}): ${errorBody}`,
      );
    }

    return (await response.json()) as AsaasPaymentResponse;
  }
}