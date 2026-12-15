import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const CreateAsaasPaymentSchema = z.object({
  orderId: z.string().trim().min(1, 'ID do pedido é obrigatório.'),
  amount: z
    .number()
    .positive('Valor deve ser maior que zero.')
    .max(999_999_99, 'Valor acima do limite permitido.'),
  description: z.string().trim().max(255).optional(),
});

export class CreateAsaasPaymentDto extends createZodDto(
  CreateAsaasPaymentSchema,
) {}