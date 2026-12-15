import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { SupabaseService } from '../supabase/supabase.service';

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
};

@Injectable()
export class StorageService {
  private readonly bucket: string;

  constructor(
    private readonly supabase: SupabaseService,
    config: ConfigService,
  ) {
    this.bucket = config.get<string>('SUPABASE_CAROUSEL_BUCKET', 'carousel');
  }

  async upload(file: Express.Multer.File, folder = 'slides') {
    // nome gerado no servidor: nunca use file.originalname no path
    const ext = EXT_BY_MIME[file.mimetype] ?? 'bin';
    const storagePath = `${folder}/${randomUUID()}.${ext}`;
    const storage = this.supabase.getClient().storage.from(this.bucket);

    const { error } = await storage.upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      cacheControl: '31536000',
      upsert: false,
    });
    if (error) {
      throw new InternalServerErrorException(
        `Falha ao enviar arquivo: ${error.message}`,
      );
    }

    const { data } = storage.getPublicUrl(storagePath);
    return { url: data.publicUrl, storagePath };
  }

  async delete(storagePath: string) {
    const { error } = await this.supabase
      .getClient()
      .storage.from(this.bucket)
      .remove([storagePath]);
    if (error) {
      throw new InternalServerErrorException(
        `Falha ao remover arquivo: ${error.message}`,
      );
    }
  }
}
