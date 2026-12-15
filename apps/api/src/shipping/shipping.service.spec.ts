import { createCipheriv, randomBytes } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { MelhorEnvioProvider } from './providers/melhor-envio.provider';
import { ShippingService } from './shipping.service';

describe('ShippingService', () => {
  let service: ShippingService;
  const prisma = {
    shippingOAuthState: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    melhorEnvioCredential: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    product: {
      findFirst: jest.fn(),
    },
  };
  const provider = {
    getAuthorizationUrl: jest.fn(),
    exchangeAuthorizationCode: jest.fn(),
    refreshAccessToken: jest.fn(),
    calculate: jest.fn(),
  };
  const originalEncryptionKey = process.env.MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY;

  function encryptToken(value: string) {
    const key = Buffer.alloc(32, 7);
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    return [
      iv.toString('base64'),
      cipher.getAuthTag().toString('base64'),
      encrypted.toString('base64'),
    ].join('.');
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY = Buffer.alloc(
      32,
      7,
    ).toString('base64');
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShippingService,
        { provide: PrismaService, useValue: prisma },
        { provide: MelhorEnvioProvider, useValue: provider },
      ],
    }).compile();

    service = module.get<ShippingService>(ShippingService);
  });

  afterAll(() => {
    if (originalEncryptionKey === undefined) {
      delete process.env.MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY;
    } else {
      process.env.MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY = originalEncryptionKey;
    }
  });

  it('creates a short-lived authorization state and URL', async () => {
    provider.getAuthorizationUrl.mockImplementation(
      (state: string) => `https://melhorenvio.test/?state=${state}`,
    );

    const result = await service.createAuthorizationUrl();

    expect(result.url).toMatch(/^https:\/\/melhorenvio\.test\/\?state=/);
    expect(prisma.shippingOAuthState.create).toHaveBeenCalledTimes(1);
  });

  it('calculates a quote with saved product values and encrypted credentials', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: 'product-1',
      price: '49.90',
      stock: 5,
      weight: '0.500',
      height: '10.00',
      width: '12.00',
      length: '15.00',
    });
    prisma.melhorEnvioCredential.findUnique.mockResolvedValue({
      accessToken: encryptToken('access-token'),
      refreshToken: encryptToken('refresh-token'),
      expiresAt: new Date(Date.now() + 5 * 60_000),
    });
    const quote = {
      id: 2,
      serviceName: 'SEDEX',
      carrierName: 'Correios',
      price: 20,
      deliveryDays: 3,
    };
    provider.calculate.mockResolvedValue([quote]);

    await expect(
      service.calculate({
        productId: 'product-1',
        postalCode: '01001000',
        quantity: 2,
      }),
    ).resolves.toEqual([quote]);
    expect(provider.calculate).toHaveBeenCalledWith(
      'access-token',
      '01001000',
      [
        {
          id: 'product-1',
          width: 12,
          height: 10,
          length: 15,
          weight: 0.5,
          insuranceValue: 49.9,
          quantity: 2,
        },
      ],
    );
  });
});
