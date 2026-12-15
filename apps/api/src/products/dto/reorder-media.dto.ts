import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const ReorderMediaSchema = z.object({
  mediaIds: z.array(z.string().min(1)).max(100),
});

export class ReorderMediaDto extends createZodDto(ReorderMediaSchema) {}
