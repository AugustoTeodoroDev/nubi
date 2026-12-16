import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AsaasHttpClient } from './asaas.http.client';
import { CreateAsaasPaymentDto } from './dto/create-as-payment.dto';
import { AsaasWebhookDto } from './dto/asaas-webhook.dto';
import { Prisma, PaymentStatus } from '../../generated/prisma/client';

const ASAAS_STATUS_MAP: Record<string, PaymentStatus> = {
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

  async createPixPayment(dto: CreateAsaasPaymentDto, userId: string) {
    if (!userId) {
      throw new UnauthorizedException('Usuário autenticado inválido.');
    }

    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, userId },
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
        value: order.total.toNumber(),
        dueDate: dueDate.toISOString().split('T')[0],
        description: `Pedido ${order.id}`,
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
        status: this.mapAsaasStatus(asaasPayment.status),
        amount: order.total,
        provider: 'asaas',
        externalId: asaasPayment.id,
        brCode: asaasPayment.pixCopyAndPaste ?? null,
        brCodeBase64: asaasPayment.pixQrCodeBase64 ?? null,
        expiresAt: asaasPayment.dueDate ? new Date(asaasPayment.dueDate) : null,
        orderId: order.id,
      },
      include: { order: true },
    });
  }

  async getPaymentByOrder(orderId: string, userId: string) {
    if (!userId) {
      throw new UnauthorizedException('Usuário autenticado inválido.');
    }

    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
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
      throw new BadRequestException('Webhook sem externalReference.');
    }

    const payment = await this.prisma.payment.findFirst({
      where: { externalId: dto.payment.id, provider: 'asaas' },
      include: { order: true },
    });

    if (!payment) {
      throw new NotFoundException(
        'Pagamento da Asaas não encontrado no banco.',
      );
    }

    if (payment.orderId !== externalReference) {
      throw new BadRequestException(
        'O pagamento não pertence ao pedido informado.',
      );
    }

    const providerAmount = new Prisma.Decimal(dto.payment.value);
    if (
      !providerAmount.equals(payment.amount) ||
      !payment.amount.equals(payment.order.total)
    ) {
      throw new BadRequestException(
        'O valor confirmado não corresponde ao pedido.',
      );
    }

    const newStatus = ASAAS_STATUS_MAP[dto.payment.status];
    if (!newStatus) {
      throw new BadRequestException('Status de pagamento desconhecido.');
    }

    if (payment.status !== 'PENDING') {
      return { message: 'O pagamento já foi finalizado.' };
    }

    if (
      newStatus === 'PAID' &&
      payment.order.status !== 'PENDING' &&
      payment.order.status !== 'PAID'
    ) {
      throw new ConflictException(
        'Não é possível confirmar o pagamento de um pedido cancelado.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const paymentUpdate = await tx.payment.updateMany({
        where: { id: payment.id, status: 'PENDING' },
        data: { status: newStatus },
      });

      if (paymentUpdate.count !== 1) {
        return { message: 'O pagamento já foi finalizado.' };
      }

      if (newStatus === 'PAID' && payment.order.status === 'PENDING') {
        const orderUpdate = await tx.order.updateMany({
          where: { id: payment.orderId, status: 'PENDING' },
          data: { status: 'PAID' },
        });
        if (orderUpdate.count !== 1) {
          throw new ConflictException(
            'O pedido não está mais pendente para pagamento.',
          );
        }
      } else if (newStatus === 'CANCELLED' || newStatus === 'FAILED') {
        await tx.order.updateMany({
          where: { id: payment.orderId, status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
      }

      const updatedPayment = await tx.payment.findUniqueOrThrow({
        where: { id: payment.id },
      });

      return {
        payment: updatedPayment,
        orderId: payment.orderId,
        status: newStatus,
      };
    });
  }

  private mapAsaasStatus(status: string): PaymentStatus {
    return ASAAS_STATUS_MAP[status] ?? 'PENDING';
  }
}
