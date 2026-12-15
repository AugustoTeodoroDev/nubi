import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const PRODUCT_MEDIA_URL_TTL_SECONDS = 60 * 60;

@Injectable()
export class SupabaseService {
  private client?: SupabaseClient;

  constructor(private readonly config: ConfigService) {}

  getClient(): SupabaseClient {
    if (this.client) {
      return this.client;
    }

    const url = this.config.getOrThrow<string>('SUPABASE_URL');
    const serviceRoleKey = this.config.getOrThrow<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );
    if (!url || !serviceRoleKey) {
      throw new ServiceUnavailableException(
        'Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_KEY) para enviar mídias.',
      );
    }

    this.client = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    return this.client;
  }

  getProductMediaBucket(): string {
    return this.config.get<string>(
      'SUPABASE_PRODUCT_MEDIA_BUCKET',
      'product-media',
    );
  }

  async createProductMediaUrl(storagePath: string): Promise<string> {
    const { data, error } = await this.getClient()
      .storage.from(this.getProductMediaBucket())
      .createSignedUrl(storagePath, PRODUCT_MEDIA_URL_TTL_SECONDS);

    if (error || !data?.signedUrl) {
      throw new InternalServerErrorException(
        `Não foi possível gerar uma URL temporária para a mídia do produto${error ? `: ${error.message}` : '.'}`,
      );
    }

    return data.signedUrl;
  }
}
