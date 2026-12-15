import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const ListProductsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(48).default(24),
});

export class ListProductsQueryDto extends createZodDto(
  ListProductsQuerySchema,
) {}
