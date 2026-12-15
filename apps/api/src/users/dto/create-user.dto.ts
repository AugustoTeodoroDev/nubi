import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const createUserSchema = z.object({
  username: z.string().trim().min(3).max(30),
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().toLowerCase(),
  cellphone: z.string().optional(),
  birthday: z.iso.date().optional(),
});

export class CreateUserDto extends createZodDto(createUserSchema) {}
