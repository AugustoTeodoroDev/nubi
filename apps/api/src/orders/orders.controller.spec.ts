import { Test, TestingModule } from '@nestjs/testing';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

describe('OrdersController', () => {
  let controller: OrdersController;
  const ordersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    cancel: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [{ provide: OrdersService, useValue: ordersService }],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
  });

  it('passes the authenticated user and order data to the service', () => {
    const dto = { items: [{ productId: 'product-1', quantity: 1 }] };
    ordersService.create.mockReturnValue({ id: 'order-1' });

    expect(controller.create({ authUserId: 'clerk-user-1' }, dto)).toEqual({
      id: 'order-1',
    });
    expect(ordersService.create).toHaveBeenCalledWith('clerk-user-1', dto);
  });
});
