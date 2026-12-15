import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const transaction = {
    product: {
      findMany: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    order: {
      create: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
  };
  const prisma = {
    user: {
      findUnique: jest.fn(),
    },
    order: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    $transaction: jest.fn((callback: (client: typeof transaction) => unknown) =>
      Promise.resolve(callback(transaction)),
    ),
  };
  let service: OrdersService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
    transaction.product.findMany.mockResolvedValue([
      { id: 'product-1', price: new Prisma.Decimal(25) },
    ]);
    transaction.product.updateMany.mockResolvedValue({ count: 1 });
    transaction.order.create.mockResolvedValue({ id: 'order-1' });
    service = new OrdersService(prisma as unknown as PrismaService);
  });

  it('creates an online order using current product prices and reserves stock', async () => {
    await expect(
      service.create('clerk-user-1', {
        items: [{ productId: 'product-1', quantity: 2 }],
      }),
    ).resolves.toEqual({ id: 'order-1' });

    expect(transaction.product.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'product-1',
        status: 'ACTIVE',
        stock: { gte: 2 },
      },
      data: { stock: { decrement: 2 } },
    });
    expect(transaction.order.create).toHaveBeenCalledTimes(1);
  });

  it('rejects orders when stock is no longer available', async () => {
    transaction.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.create('clerk-user-1', {
        items: [{ productId: 'product-1', quantity: 2 }],
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.order.create).not.toHaveBeenCalled();
  });

  it('does not expose orders belonging to another user', async () => {
    prisma.order.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne('clerk-user-1', 'other-order'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'other-order',
          userId: 'user-1',
        },
      }),
    );
  });

  it('cancels a pending order and restores its reserved stock', async () => {
    transaction.order.findFirst.mockResolvedValue({
      id: 'order-1',
      status: 'PENDING',
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      items: [{ productId: 'product-1', quantity: 2 }],
    });
    transaction.order.updateMany.mockResolvedValue({ count: 1 });
    transaction.product.update.mockResolvedValue({});

    await expect(service.cancel('clerk-user-1', 'order-1')).resolves.toEqual({
      success: true,
      status: 'CANCELLED',
    });
    expect(transaction.order.updateMany).toHaveBeenCalledTimes(1);
    expect(transaction.product.update).toHaveBeenCalledWith({
      where: { id: 'product-1' },
      data: { stock: { increment: 2 } },
    });
  });
});
