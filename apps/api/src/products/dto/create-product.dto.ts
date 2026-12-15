import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const CreateProductSchema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório').max(160),
  description: z.string().trim().max(5000).nullable().optional(),
  sku: z.string().trim().max(64).nullable().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
  price: z
    .number()
    .finite()
    .positive('Preço deve ser maior que zero')
    .max(99_999_999.99, 'Preço acima do limite permitido'),
  stock: z
    .number()
    .int('Estoque deve ser um número inteiro')
    .nonnegative('Estoque não pode ser negativo')
    .max(2_000_000_000)
    .default(0),
  weight: z.number().finite().positive().max(99_999.999),
  height: z.number().finite().positive().max(99_999.99),
  width: z.number().finite().positive().max(99_999.99),
  length: z.number().finite().positive().max(99_999.99),
});

export class CreateProductDto extends createZodDto(CreateProductSchema) {}
