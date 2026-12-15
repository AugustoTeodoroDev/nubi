import { Test, TestingModule } from '@nestjs/testing';
import { ShippingController } from './shipping.controller';
import { ShippingService } from './shipping.service';

describe('ShippingController', () => {
  let controller: ShippingController;
  const originalWebOrigin = process.env.WEB_ORIGIN;
  const shippingService = {
    calculate: jest.fn(),
    createAuthorizationUrl: jest.fn(),
    completeAuthorization: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.WEB_ORIGIN = 'http://localhost:3000';
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ShippingController],
      providers: [{ provide: ShippingService, useValue: shippingService }],
    }).compile();

    controller = module.get<ShippingController>(ShippingController);
  });

  afterAll(() => {
    if (originalWebOrigin === undefined) delete process.env.WEB_ORIGIN;
    else process.env.WEB_ORIGIN = originalWebOrigin;
  });

  it('passes quote input to the shipping service', async () => {
    const dto = {
      productId: 'product-1',
      postalCode: '01001000',
      quantity: 2,
    };
    shippingService.calculate.mockResolvedValue([]);

    await expect(controller.calculate(dto)).resolves.toEqual([]);
    expect(shippingService.calculate).toHaveBeenCalledWith(dto);
  });

  it('passes callback credentials to the shipping service', async () => {
    await expect(
      controller.completeAuthorization(
        'authorization-code',
        'state',
        undefined,
      ),
    ).resolves.toEqual({
      url: 'http://localhost:3000/admin?shipping=connected',
      statusCode: 302,
    });
    expect(shippingService.completeAuthorization).toHaveBeenCalledWith(
      'authorization-code',
      'state',
    );
  });
});
