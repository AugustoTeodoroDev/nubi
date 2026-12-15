import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const listUsersQuerySchema = z.object({
  search: z.string().trim().optional(),

  role: z.enum(['ADMIN', 'USER', 'STORE']).optional(),

  active: z.preprocess((value) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
  }, z.boolean().optional()),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export class ListUsersQueryDto extends createZodDto(listUsersQuerySchema) {}
