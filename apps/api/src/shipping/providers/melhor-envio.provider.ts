import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { z } from 'zod';
import {
  OAuthTokenResponse,
  ShippingProduct,
  ShippingProvider,
  ShippingQuote,
} from './shipping-provider.interface';

const MELHOR_ENVIO_API = {
  production: 'https://melhorenvio.com.br',
  sandbox: 'https://sandbox.melhorenvio.com.br',
} as const;

const MELHOR_ENVIO_SCOPES = ['shipping-calculate'] as const;

const TokenResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).optional(),
  expires_in: z.coerce.number().int().positive(),
});

const QuoteResponseSchema = z.array(
  z.object({
    id: z.union([z.string(), z.number()]),
    name: z.string(),
    price: z.coerce.number().finite().nonnegative().optional(),
    custom_price: z.coerce.number().finite().nonnegative().optional(),
    delivery_time: z.coerce.number().int().nonnegative().optional(),
    custom_delivery_time: z.coerce.number().int().nonnegative().optional(),
    company: z.object({ name: z.string() }).optional(),
    error: z.string().optional(),
  }),
);

export class MelhorEnvioAuthenticationError extends Error {}

@Injectable()
export class MelhorEnvioProvider implements ShippingProvider {
  constructor(private readonly config: ConfigService) {}

  getAuthorizationUrl(state: string): string {
    const url = new URL('/oauth/authorize', this.baseUrl);

    url.searchParams.set(
      'client_id',
      this.config.getOrThrow<string>('MELHOR_ENVIO_CLIENT_ID'),
    );
    url.searchParams.set(
      'redirect_uri',
      this.config.getOrThrow<string>('MELHOR_ENVIO_REDIRECT_URI'),
    );
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', state);
    url.searchParams.set('scope', MELHOR_ENVIO_SCOPES.join(' '));

    return url.toString();
  }

  async exchangeAuthorizationCode(code: string): Promise<OAuthTokenResponse> {
    return this.requestToken({
      grant_type: 'authorization_code',
      client_id: this.config.getOrThrow<string>('MELHOR_ENVIO_CLIENT_ID'),
      client_secret: this.config.getOrThrow<string>('MELHOR_ENVIO_CLIENT_SECRET'),
      redirect_uri: this.config.getOrThrow<string>('MELHOR_ENVIO_REDIRECT_URI'),
      code,
    });
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokenResponse> {
    return this.requestToken({
      grant_type: 'refresh_token',
      client_id: this.config.getOrThrow<string>('MELHOR_ENVIO_CLIENT_ID'),
      client_secret: this.config.getOrThrow<string>('MELHOR_ENVIO_CLIENT_SECRET'),
      refresh_token: refreshToken,
    });
  }

  async calculate(
    accessToken: string,
    destinationPostalCode: string,
    products: ShippingProduct[],
  ): Promise<ShippingQuote[]> {
    const originPostalCode = this.config
      .getOrThrow<string>('MELHOR_ENVIO_FROM_POSTAL_CODE')
      .replace(/\D/g, '');
    if (!/^\d{8}$/.test(originPostalCode)) {
      throw new ServiceUnavailableException(
        'Configure um CEP de origem válido para calcular o frete.',
      );
    }

    const userAgent = this.config.getOrThrow<string>('MELHOR_ENVIO_USER_AGENT');

    const body = {
      from: {
        postal_code: originPostalCode,
      },
      to: {
        postal_code: destinationPostalCode,
      },
      products: products.map((product) => ({
        id: product.id,
        width: product.width,
        height: product.height,
        length: product.length,
        weight: product.weight,
        insurance_value: product.insuranceValue,
        quantity: product.quantity,
      })),
      options: {
        receipt: false,
        own_hand: false,
      },
    };

    console.log(
      '[Melhor Envio] Produtos enviados:',
      JSON.stringify(body.products, null, 2),
    );

    try {
      const response = await axios.post<unknown>(
        `${this.baseUrl}/api/v2/me/shipment/calculate`,
        body,
        {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'User-Agent': userAgent,
          },
          timeout: 15_000,
        },
      );

      console.log(
        '[Melhor Envio] Resposta bruta da cotação:',
        JSON.stringify(response.data, null, 2),
      );

      const result = QuoteResponseSchema.safeParse(response.data);
      if (!result.success) {
        throw new BadGatewayException(
          'O Melhor Envio retornou uma cotação em formato inválido.',
        );
      }

      return result.data
        .filter((quote) => !quote.error)
        .flatMap((quote): ShippingQuote[] => {
          const price = quote.custom_price ?? quote.price;
          if (price === undefined) return [];

          return [
            {
              id: quote.id,
              serviceName: quote.name,
              carrierName: quote.company?.name ?? 'Transportadora',
              price,
              deliveryDays:
                quote.custom_delivery_time ?? quote.delivery_time ?? null,
            },
          ];
        });
    } catch (error) {
      if (error instanceof BadGatewayException) throw error;
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        throw new MelhorEnvioAuthenticationError();
      }
      throw new BadGatewayException(
        'Não foi possível consultar os serviços de frete no Melhor Envio.',
      );
    }
  }

  private async requestToken(
    payload: Record<string, string>,
  ): Promise<OAuthTokenResponse> {
    try {
      const response = await axios.post<unknown>(
        `${this.baseUrl}/oauth/token`,
        payload,
        {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          timeout: 15_000,
        },
      );

      const token = TokenResponseSchema.safeParse(response.data);
      if (!token.success) {
        throw new BadGatewayException(
          'O Melhor Envio retornou dados de autenticação inválidos.',
        );
      }

      return {
        accessToken: token.data.access_token,
        refreshToken: token.data.refresh_token,
        expiresIn: token.data.expires_in,
      };
    } catch (error) {
      if (error instanceof BadGatewayException) throw error;
      throw new BadGatewayException(
        'Não foi possível autenticar com o Melhor Envio.',
      );
    }
  }

  private get baseUrl(): string {
    const environment = this.config.get<string>('MELHOR_ENVIO_ENVIRONMENT', 'sandbox');

    if (environment !== 'sandbox' && environment !== 'production') {
      throw new ServiceUnavailableException(
        'MELHOR_ENVIO_ENVIRONMENT deve ser sandbox ou production.',
      );
    }

    return MELHOR_ENVIO_API[environment];
  }
}
