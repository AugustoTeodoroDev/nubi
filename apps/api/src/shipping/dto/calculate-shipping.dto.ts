import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const CalculateShippingSchema = z.object({
  productId: z.string().trim().min(1),
  postalCode: z
    .string()
    .trim()
    .transform((value) => value.replace(/\D/g, ''))
    .pipe(z.string().regex(/^\d{8}$/, 'Informe um CEP válido.')),
  quantity: z.number().int().positive().max(100),
});

export class CalculateShippingDto extends createZodDto(
  CalculateShippingSchema,
) {}
