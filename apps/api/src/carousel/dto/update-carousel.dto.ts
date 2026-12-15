import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const UpdateCarouselItemSchema = z.object({
  id: z.string(),
  altText: z.string().trim().max(250).optional(),
  position: z.number().int().min(0),
});

const UpdateCarouselSchema = z.object({
  items: z
    .array(UpdateCarouselItemSchema)
    .max(10)
    .refine((items) => new Set(items.map((i) => i.id)).size === items.length, {
      message: 'Ids duplicados.',
    }),
});

export class UpdateCarouselDto extends createZodDto(UpdateCarouselSchema) {}
