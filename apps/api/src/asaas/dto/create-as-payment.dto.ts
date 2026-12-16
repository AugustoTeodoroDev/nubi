import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const CreateAsaasPaymentSchema = z.object({
  orderId: z.string().trim().min(1, 'ID do pedido é obrigatório.'),
});

export class CreateAsaasPaymentDto extends createZodDto(
  CreateAsaasPaymentSchema,
) {}
