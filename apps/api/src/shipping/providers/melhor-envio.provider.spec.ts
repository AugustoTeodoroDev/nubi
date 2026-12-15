import axios from 'axios';
import { MelhorEnvioProvider } from './melhor-envio.provider';

describe('MelhorEnvioProvider', () => {
  const provider = new MelhorEnvioProvider();
  const env = {
    MELHOR_ENVIO_ENVIRONMENT: process.env.MELHOR_ENVIO_ENVIRONMENT,
    MELHOR_ENVIO_CLIENT_ID: process.env.MELHOR_ENVIO_CLIENT_ID,
    MELHOR_ENVIO_CLIENT_SECRET: process.env.MELHOR_ENVIO_CLIENT_SECRET,
    MELHOR_ENVIO_REDIRECT_URI: process.env.MELHOR_ENVIO_REDIRECT_URI,
    MELHOR_ENVIO_FROM_POSTAL_CODE: process.env.MELHOR_ENVIO_FROM_POSTAL_CODE,
    MELHOR_ENVIO_USER_AGENT: process.env.MELHOR_ENVIO_USER_AGENT,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(axios, 'post');
    process.env.MELHOR_ENVIO_ENVIRONMENT = 'sandbox';
    process.env.MELHOR_ENVIO_CLIENT_ID = 'client-id';
    process.env.MELHOR_ENVIO_CLIENT_SECRET = 'client-secret';
    process.env.MELHOR_ENVIO_REDIRECT_URI =
      'https://api.example.com/api/shipping/melhor-envio/callback';
    process.env.MELHOR_ENVIO_FROM_POSTAL_CODE = '96020-360';
    process.env.MELHOR_ENVIO_USER_AGENT = 'Nubi (support@example.com)';
  });

  afterAll(() => {
    jest.restoreAllMocks();
    for (const [name, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  it('creates an OAuth URL with only the shipping calculation permission', () => {
    const url = new URL(provider.getAuthorizationUrl('safe-state'));

    expect(url.origin).toBe('https://sandbox.melhorenvio.com.br');
    expect(url.pathname).toBe('/oauth/authorize');
    expect(url.searchParams.get('scope')).toBe('shipping-calculate');
    expect(url.searchParams.get('state')).toBe('safe-state');
    expect(url.searchParams.get('redirect_uri')).toBe(
      process.env.MELHOR_ENVIO_REDIRECT_URI,
    );
  });

  it('sends product details and returns Melhor Envio custom price and delivery time', async () => {
    const post = jest.spyOn(axios, 'post').mockResolvedValue({
      data: [
        {
          id: 1,
          name: 'PAC',
          price: '35.00',
          custom_price: '31.50',
          delivery_time: 8,
          custom_delivery_time: 6,
          company: { name: 'Correios' },
        },
      ],
    });

    await expect(
      provider.calculate('access-token', '01001000', [
        {
          id: 'product-1',
          width: 12,
          height: 10,
          length: 15,
          weight: 0.5,
          insuranceValue: 49.9,
          quantity: 2,
        },
      ]),
    ).resolves.toEqual([
      {
        id: 1,
        serviceName: 'PAC',
        carrierName: 'Correios',
        price: 31.5,
        deliveryDays: 6,
      },
    ]);

    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0]?.[0]).toBe(
      'https://sandbox.melhorenvio.com.br/api/v2/me/shipment/calculate',
    );
    const requestBody: unknown = post.mock.calls[0]?.[1];
    expect(requestBody).toEqual({
      from: { postal_code: '96020360' },
      to: { postal_code: '01001000' },
      products: [
        {
          id: 'product-1',
          width: 12,
          height: 10,
          length: 15,
          weight: 0.5,
          insurance_value: 49.9,
          quantity: 2,
        },
      ],
      options: { receipt: false, own_hand: false },
    });
    const config = post.mock.calls[0]?.[2];
    expect(config?.headers).toMatchObject({
      Authorization: 'Bearer access-token',
      'User-Agent': process.env.MELHOR_ENVIO_USER_AGENT,
    });
  });
});
