import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { UpdateCarouselDto } from './dto/update-carousel.dto';
import { CarouselItem, MediaType } from '../../generated/prisma/client';

const MAX_ITEMS = 10;
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

@Injectable()
export class CarouselService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // Mapeia para o formato que o front espera (type em vez de mediaType)
  private toDto(item: CarouselItem) {
    return {
      id: item.id,
      url: item.url,
      type: item.mediaType,
      altText: item.altText,
      position: item.position,
      linkUrl: item.linkUrl,
      active: item.active,
    };
  }

  async list() {
    const items = await this.prisma.carouselItem.findMany({
      orderBy: { position: 'asc' },
    });
    return items.map((i) => this.toDto(i));
  }

  async upload(files: Express.Multer.File[]) {
    if (!files?.length)
      throw new BadRequestException('Nenhum arquivo enviado.');

    const current = await this.prisma.carouselItem.count();
    if (current + files.length > MAX_ITEMS) {
      throw new BadRequestException(
        `O carrossel aceita no máximo ${MAX_ITEMS} itens.`,
      );
    }

    files.forEach((f) => this.validateFile(f));

    const last = await this.prisma.carouselItem.aggregate({
      _max: { position: true },
    });
    let next = (last._max.position ?? -1) + 1;

    const uploaded: string[] = [];
    try {
      const created: CarouselItem[] = [];
      for (const file of files) {
        const { url, storagePath } = await this.storage.upload(file);
        uploaded.push(storagePath);
        created.push(
          await this.prisma.carouselItem.create({
            data: {
              url,
              storagePath,
              mediaType: file.mimetype.startsWith('video/')
                ? MediaType.VIDEO
                : MediaType.IMAGE,
              mimeType: file.mimetype,
              sizeBytes: file.size,
              position: next++,
            },
          }),
        );
      }
      return created.map((i) => this.toDto(i));
    } catch (e) {
      // rollback do storage: o que já subiu e não ficou referenciado
      await Promise.allSettled(uploaded.map((p) => this.storage.delete(p)));
      await this.prisma.carouselItem.deleteMany({
        where: { storagePath: { in: uploaded } },
      });
      throw e;
    }
  }

  async update(dto: UpdateCarouselDto) {
    const ids = dto.items.map((i) => i.id);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('IDs duplicados.');
    }
    const found = await this.prisma.carouselItem.count({
      where: { id: { in: ids } },
    });
    if (found !== ids.length) {
      throw new BadRequestException(
        'Algum item não existe mais. Atualize a página.',
      );
    }

    await this.prisma.$transaction(
      dto.items.map((i) =>
        this.prisma.carouselItem.update({
          where: { id: i.id },
          data: { altText: i.altText?.trim() || null, position: i.position },
        }),
      ),
    );
    return this.list();
  }

  async remove(id: string) {
    const item = await this.prisma.carouselItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Item não encontrado.');
    await this.prisma.carouselItem.delete({ where: { id } });
    await this.storage.delete(item.storagePath).catch(() => null);
  }

  private validateFile(file: Express.Multer.File) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException(`Tipo não permitido: ${file.mimetype}`);
    }
    const isVideo = file.mimetype.startsWith('video/');
    if (file.size > (isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE)) {
      throw new BadRequestException(
        `Arquivo muito grande: ${file.originalname}`,
      );
    }
    if (!this.matchesMagicBytes(file)) {
      throw new BadRequestException(`Conteúdo inválido: ${file.originalname}`);
    }
  }

  // O mimetype vem do cliente e é falsificável; confere os primeiros bytes.
  private matchesMagicBytes(file: Express.Multer.File): boolean {
    const b = file.buffer;
    if (!b || b.length < 12) return false;
    switch (file.mimetype) {
      case 'image/jpeg':
        return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
      case 'image/png':
        return b
          .subarray(0, 8)
          .equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          );
      case 'image/webp':
        return (
          b.toString('ascii', 0, 4) === 'RIFF' &&
          b.toString('ascii', 8, 12) === 'WEBP'
        );
      case 'video/mp4':
      case 'video/quicktime':
        return b.toString('ascii', 4, 8) === 'ftyp';
      case 'video/webm':
        return b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
      default:
        return false;
    }
  }
}
