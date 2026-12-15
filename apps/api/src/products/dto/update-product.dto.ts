import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const UpdateProductSchema = z
  .object({
    name: z.string().trim().min(1, 'Nome é obrigatório').max(160).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    sku: z.string().trim().max(64).nullable().optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
    price: z
      .number()
      .finite()
      .positive('Preço deve ser maior que zero')
      .max(99_999_999.99, 'Preço acima do limite permitido')
      .optional(),
    stock: z
      .number()
      .int('Estoque deve ser um número inteiro')
      .nonnegative('Estoque não pode ser negativo')
      .max(2_000_000_000)
      .optional(),
    weight: z.number().finite().positive().max(99_999.999).optional(),
    height: z.number().finite().positive().max(99_999.99).optional(),
    width: z.number().finite().positive().max(99_999.99).optional(),
    length: z.number().finite().positive().max(99_999.99).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export class UpdateProductDto extends createZodDto(UpdateProductSchema) {}
