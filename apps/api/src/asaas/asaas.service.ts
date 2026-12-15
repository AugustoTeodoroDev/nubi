import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AsaasHttpClient } from './asaas.http.client';
import { CreateAsaasPaymentDto } from './dto/create-as-payment.dto';
import { AsaasWebhookDto } from './dto/asaas-webhook.dto';
import { Prisma, PaymentStatus } from '../../generated/prisma/client';

const ASAAS_STATUS_MAP: Record<string, string> = {
  PENDING: 'PENDING',
  RECEIVED: 'PAID',
  CONFIRMED: 'PAID',
  OVERDUE: 'FAILED',
  CANCELED: 'CANCELLED',
  REFUNDED: 'CANCELLED',
};

@Injectable()
export class AsaasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly asaasClient: AsaasHttpClient,
  ) {}

  async createPixPayment(
    dto: CreateAsaasPaymentDto,
    authUserId: string,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, userId: authUserId },
      include: { payments: true },
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado.');
    }

    if (order.status !== 'PENDING') {
      throw new ConflictException(
        'Somente pedidos pendentes podem gerar cobrança.',
      );
    }

    const existingPayment = order.payments.find(
      (p) => p.status === 'PENDING' || p.status === 'PAID',
    );

    if (existingPayment) {
      throw new ConflictException(
        'Este pedido já possui um pagamento pendente ou confirmado.',
      );
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 3);

    let asaasPayment;
    try {
      asaasPayment = await this.asaasClient.createPayment({
        billingType: 'PIX',
        value: dto.amount,
        dueDate: dueDate.toISOString().split('T')[0],
        description: dto.description ?? `Pedido ${order.id}`,
        externalReference: order.id,
      });
    } catch (error) {
      throw new InternalServerErrorException(
        'Não foi possível criar a cobrança na Asaas.',
      );
    }

    return this.prisma.payment.create({
      data: {
        method: 'PIX',
        status: this.mapAsaasStatus(asaasPayment.status) as PaymentStatus,
        amount: new Prisma.Decimal(asaasPayment.value),
        provider: 'asaas',
        externalId: asaasPayment.id,
        brCode: asaasPayment.pixCopyAndPaste ?? null,
        brCodeBase64: asaasPayment.pixQrCodeBase64 ?? null,
        expiresAt: asaasPayment.dueDate
          ? new Date(asaasPayment.dueDate)
          : null,
        orderId: order.id,
      },
      include: { order: true },
    });
  }

  async getPaymentByOrder(orderId: string, authUserId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId: authUserId },
      include: { payments: true },
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado.');
    }

    return order.payments;
  }

  async processWebhook(dto: AsaasWebhookDto) {
    const externalReference = dto.payment.externalReference;
    if (!externalReference) {
      throw new Error('Webhook sem externalReference.');
    }

    const order = await this.prisma.order.findUnique({
      where: { id: externalReference },
      include: { payments: true },
    });

    if (!order) {
      throw new NotFoundException(
        'Pedido vinculado ao webhook não encontrado.',
      );
    }

    const payment = await this.prisma.payment.findFirst({
      where: { externalId: dto.payment.id },
    });

    if (!payment) {
      throw new NotFoundException(
        'Pagamento da Asaas não encontrado no banco.',
      );
    }

    const newStatus = ASAAS_STATUS_MAP[dto.payment.status] ?? payment.status;

    if (payment.status === newStatus) {
      return { message: 'Status já está atualizado.' };
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: { status: newStatus as PaymentStatus },
      });

      if (newStatus === 'PAID') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'PAID' },
        });
      } else if (newStatus === 'CANCELLED' || newStatus === 'FAILED') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'CANCELLED' },
        });
      }

      return {
        payment: updatedPayment,
        orderId: order.id,
        status: newStatus,
      };
    });
  }

  private mapAsaasStatus(status: string): PaymentStatus {
    return (ASAAS_STATUS_MAP[status] ?? 'PENDING') as PaymentStatus;
  }
}
