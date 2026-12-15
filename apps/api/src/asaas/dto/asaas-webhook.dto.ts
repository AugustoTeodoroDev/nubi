import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const AsaasWebhookSchema = z.object({
  event: z.string(),
  payment: z.object({
    id: z.string(),
    externalReference: z.string().nullable(),
    status: z.string(),
    value: z.number(),
    dueDate: z.string().nullable(),
  }),
});

export class AsaasWebhookDto extends createZodDto(AsaasWebhookSchema) {}