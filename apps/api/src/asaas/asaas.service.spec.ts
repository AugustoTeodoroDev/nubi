import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { AsaasService } from './asaas.service';

describe('AsaasService', () => {
  const order = {
    id: 'order-1',
    userId: 'user-1',
    status: 'PENDING',
    total: new Prisma.Decimal('25.50'),
    payments: [],
  };
  const payment = {
    id: 'payment-1',
    orderId: 'order-1',
    status: 'PENDING',
    amount: new Prisma.Decimal('25.50'),
    order: {
      id: 'order-1',
      status: 'PENDING',
      total: new Prisma.Decimal('25.50'),
    },
  };

  const prisma = {
    order: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
    payment: {
      create: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const asaasClient = {
    createPayment: jest.fn(),
  };

  let service: AsaasService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) =>
      callback({
        payment: {
          updateMany: prisma.payment.updateMany,
          findUniqueOrThrow: prisma.payment.findUniqueOrThrow,
        },
        order: { updateMany: prisma.order.updateMany },
      }),
    );
    service = new AsaasService(prisma as never, asaasClient as never);
  });

  it('uses the stored order total instead of a client-provided amount', async () => {
    prisma.order.findFirst.mockResolvedValue(order);
    asaasClient.createPayment.mockResolvedValue({
      id: 'asaas-payment-1',
      status: 'PENDING',
      value: 25.5,
      dueDate: null,
      pixCopyAndPaste: null,
      pixQrCodeBase64: null,
    });
    prisma.payment.create.mockResolvedValue({ id: 'payment-1' });

    await service.createPixPayment({ orderId: order.id }, order.userId);

    expect(asaasClient.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ value: 25.5, externalReference: order.id }),
    );
    expect(prisma.payment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ amount: order.total }),
      }),
    );
  });

  it('rejects webhook references that do not match the stored payment order', async () => {
    prisma.payment.findFirst.mockResolvedValue(payment);

    await expect(
      service.processWebhook({
        event: 'PAYMENT_CONFIRMED',
        payment: {
          id: 'asaas-payment-1',
          externalReference: 'another-order',
          status: 'CONFIRMED',
          value: 25.5,
          dueDate: null,
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects webhook confirmation when the provider amount differs', async () => {
    prisma.payment.findFirst.mockResolvedValue(payment);

    await expect(
      service.processWebhook({
        event: 'PAYMENT_CONFIRMED',
        payment: {
          id: 'asaas-payment-1',
          externalReference: order.id,
          status: 'CONFIRMED',
          value: 1,
          dueDate: null,
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('updates both payment and order for a valid confirmation', async () => {
    prisma.payment.findFirst.mockResolvedValue(payment);
    prisma.payment.updateMany.mockResolvedValue({ count: 1 });
    prisma.order.updateMany.mockResolvedValue({ count: 1 });
    prisma.payment.findUniqueOrThrow.mockResolvedValue({
      id: payment.id,
      status: 'PAID',
    });

    await expect(
      service.processWebhook({
        event: 'PAYMENT_CONFIRMED',
        payment: {
          id: 'asaas-payment-1',
          externalReference: order.id,
          status: 'CONFIRMED',
          value: 25.5,
          dueDate: null,
        },
      }),
    ).resolves.toEqual({
      payment: { id: payment.id, status: 'PAID' },
      orderId: order.id,
      status: 'PAID',
    });
    expect(prisma.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'PAID' } }),
    );
    expect(prisma.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'PAID' } }),
    );
  });
});
