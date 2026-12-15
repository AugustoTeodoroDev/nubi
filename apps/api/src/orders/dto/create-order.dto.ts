import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const CreateOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.number().int().positive().max(2_000_000_000),
      }),
    )
    .min(1, 'O pedido deve conter ao menos um produto.')
    .max(50, 'O pedido pode conter no máximo 50 produtos.')
    .refine(
      (items) =>
        new Set(items.map((item) => item.productId)).size === items.length,
      'Cada produto deve aparecer apenas uma vez no pedido.',
    ),
});

export class CreateOrderDto extends createZodDto(CreateOrderSchema) {}
