import { z } from 'zod';

const configSchema = z.object({
  DATABASE_URL: z.string().url(),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  DEV_AUTH_BYPASS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  PORT: z.coerce.number().default(3001),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
  CLERK_SECRET_KEY: z.string().min(1),
  CLERK_AUTHORIZED_PARTIES: z.string().optional(),
  ASAAS_API_KEY: z.string().min(1),
  ASAAS_WEBHOOK_TOKEN: z.string().min(1),
  ASAAS_BASE_URL: z.string().url().optional(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_PRODUCT_MEDIA_BUCKET: z.string().optional(),
  SUPABASE_CAROUSEL_BUCKET: z.string().default('carousel'),
  MELHOR_ENVIO_ENVIRONMENT: z
    .enum(['sandbox', 'production'])
    .default('sandbox'),
  MELHOR_ENVIO_CLIENT_ID: z.string().min(1),
  MELHOR_ENVIO_CLIENT_SECRET: z.string().min(1),
  MELHOR_ENVIO_REDIRECT_URI: z.string().url(),
  MELHOR_ENVIO_FROM_POSTAL_CODE: z.string().regex(/^\d{8}$/),
  MELHOR_ENVIO_USER_AGENT: z.string().min(1),
  MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY: z.string().min(1),
});

export type Env = z.infer<typeof configSchema>;

export function validate(config: Record<string, unknown>) {
  const parsed = configSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(
      `Configuração inválida: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`,
    );
  }
  return parsed.data;
}
