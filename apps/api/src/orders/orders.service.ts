import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

const ORDER_INCLUDE = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          media: {
            orderBy: { position: 'asc' as const },
            take: 1,
          },
        },
      },
    },
  },
  payments: {
    select: {
      id: true,
      method: true,
      status: true,
      amount: true,
      expiresAt: true,
    },
    orderBy: { createdAt: 'desc' as const },
  },
} satisfies Prisma.OrderInclude;

const MAX_ORDER_TOTAL = new Prisma.Decimal('99999999.99');

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private async getUser(authUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        authProvider_authUserId: {
          authProvider: 'clerk',
          authUserId,
        },
      },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado no banco.');
    }

    return user;
  }

  async create(authUserId: string, dto: CreateOrderDto) {
    const user = await this.getUser(authUserId);

    return this.prisma.$transaction(async (transaction) => {
      const products = await this.reserveProducts(transaction, dto.items);
      const totals = this.calculateTotals(dto.items, products);

      return transaction.order.create({
        data: {
          status: 'PENDING',
          userId: user.id,
          subtotal: totals.subtotal,
          discount: new Prisma.Decimal(0),
          total: totals.subtotal,
          items: {
            create: this.createOrderItems(dto.items, products),
          },
        },
        include: ORDER_INCLUDE,
      });
    });
  }

  async findAll(authUserId: string) {
    const user = await this.getUser(authUserId);

    return this.prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: ORDER_INCLUDE,
    });
  }

  async findOne(authUserId: string, orderId: string) {
    const user = await this.getUser(authUserId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId: user.id },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado.');
    }

    return order;
  }

  async update(authUserId: string, orderId: string, dto: CreateOrderDto) {
    const user = await this.getUser(authUserId);

    return this.prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findFirst({
        where: { id: orderId, userId: user.id },
        include: { items: true },
      });

      if (!order) {
        throw new NotFoundException('Pedido não encontrado.');
      }
      if (order.status !== 'PENDING') {
        throw new ConflictException(
          'Somente pedidos pendentes podem ser alterados.',
        );
      }

      await this.claimPendingOrder(transaction, order, user.id);
      await this.restoreProducts(transaction, order.items);
      const products = await this.reserveProducts(transaction, dto.items);
      const totals = this.calculateTotals(dto.items, products);

      return transaction.order.update({
        where: { id: orderId },
        data: {
          subtotal: totals.subtotal,
          discount: new Prisma.Decimal(0),
          total: totals.subtotal,
          items: {
            deleteMany: {},
            create: this.createOrderItems(dto.items, products),
          },
        },
        include: ORDER_INCLUDE,
      });
    });
  }

  async cancel(authUserId: string, orderId: string) {
    const user = await this.getUser(authUserId);

    await this.prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findFirst({
        where: { id: orderId, userId: user.id },
        include: { items: true },
      });

      if (!order) {
        throw new NotFoundException('Pedido não encontrado.');
      }
      if (order.status !== 'PENDING') {
        throw new ConflictException(
          'Somente pedidos pendentes podem ser cancelados.',
        );
      }

      await this.claimPendingOrder(transaction, order, user.id, 'CANCELLED');
      await this.restoreProducts(transaction, order.items);
    });

    return { success: true, status: 'CANCELLED' as const };
  }

  private async claimPendingOrder(
    transaction: Prisma.TransactionClient,
    order: { id: string; updatedAt: Date },
    userId: string,
    status?: 'CANCELLED',
  ) {
    const now = new Date();
    const updatedAt = new Date(
      Math.max(now.getTime(), order.updatedAt.getTime() + 1),
    );
    const result = await transaction.order.updateMany({
      where: {
        id: order.id,
        userId,
        status: 'PENDING',
        updatedAt: order.updatedAt,
      },
      data: { updatedAt, ...(status ? { status } : {}) },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        'O pedido foi alterado. Atualize os dados e tente novamente.',
      );
    }
  }

  private async reserveProducts(
    transaction: Prisma.TransactionClient,
    items: CreateOrderDto['items'],
  ) {
    const products = await transaction.product.findMany({
      where: {
        id: { in: items.map((item) => item.productId) },
        status: 'ACTIVE',
      },
      select: { id: true, price: true },
    });
    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );

    if (productsById.size !== items.length) {
      throw new NotFoundException(
        'Um ou mais produtos não estão disponíveis para compra.',
      );
    }

    for (const { productId, quantity } of items) {
      const result = await transaction.product.updateMany({
        where: {
          id: productId,
          status: 'ACTIVE',
          stock: { gte: quantity },
        },
        data: { stock: { decrement: quantity } },
      });

      if (result.count !== 1) {
        throw new ConflictException(
          'Estoque insuficiente para um ou mais produtos.',
        );
      }
    }

    return productsById;
  }

  private async restoreProducts(
    transaction: Prisma.TransactionClient,
    items: Array<{ productId: string; quantity: number }>,
  ) {
    for (const { productId, quantity } of items) {
      await transaction.product.update({
        where: { id: productId },
        data: { stock: { increment: quantity } },
      });
    }
  }

  private createOrderItems(
    items: CreateOrderDto['items'],
    products: Map<string, { price: Prisma.Decimal }>,
  ) {
    return items.map(({ productId, quantity }) => {
      const product = products.get(productId);
      if (!product) {
        throw new NotFoundException('Produto não encontrado.');
      }

      return {
        productId,
        quantity,
        unitPrice: product.price,
        total: product.price.mul(quantity),
      };
    });
  }

  private calculateTotals(
    items: CreateOrderDto['items'],
    products: Map<string, { price: Prisma.Decimal }>,
  ) {
    const subtotal = items.reduce((total, { productId, quantity }) => {
      const product = products.get(productId);
      if (!product) {
        throw new NotFoundException('Produto não encontrado.');
      }

      return total.add(product.price.mul(quantity));
    }, new Prisma.Decimal(0));

    if (subtotal.gt(MAX_ORDER_TOTAL)) {
      throw new BadRequestException(
        'O valor total do pedido excede o limite permitido.',
      );
    }

    return { subtotal };
  }
}
