import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { ReorderMediaDto } from './dto/reorder-media.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import 'multer';

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;
const MAX_MEDIA_FILES = 6;

function hasFtypBrand(buffer: Buffer, acceptedBrands: string[]) {
  return (
    buffer.length >= 12 &&
    buffer.toString('ascii', 4, 8) === 'ftyp' &&
    acceptedBrands.includes(buffer.toString('ascii', 8, 12))
  );
}

const MEDIA_SIGNATURES: Record<string, (buffer: Buffer) => boolean> = {
  'image/jpeg': (buffer) =>
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff,
  'image/png': (buffer) =>
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (buffer) =>
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP',
  'video/mp4': (buffer) =>
    hasFtypBrand(buffer, [
      'avc1',
      'dash',
      'isom',
      'iso2',
      'iso3',
      'iso4',
      'iso5',
      'iso6',
      'M4V ',
      'mp41',
      'mp42',
      'mp4v',
      'MSNV',
    ]),
  'video/quicktime': (buffer) => hasFtypBrand(buffer, ['qt  ']),
  'video/webm': (buffer) =>
    buffer.length >= 4 &&
    buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])),
};

function normalizePagination(query: ListProductsQueryDto) {
  const page = Number.isInteger(query.page) && query.page > 0 ? query.page : 1;
  const limit =
    Number.isInteger(query.limit) && query.limit > 0
      ? Math.min(query.limit, 48)
      : 24;

  return { page, limit };
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly supabase: SupabaseService,
  ) {}

  create(dto: CreateProductDto) {
    return this.prisma.product.create({
      data: {
        ...dto,
        price: new Prisma.Decimal(dto.price),
      },
      include: { media: { orderBy: { position: 'asc' } } },
    });
  }

  private async findProducts(
    query: ListProductsQueryDto,
    includeInactive: boolean,
  ) {
    const { page, limit } = normalizePagination(query);
    const search = query.q?.trim();

    const where: Prisma.ProductWhereInput = {
      ...(includeInactive ? {} : { status: 'ACTIVE', stock: { gt: 0 } }),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          media: { orderBy: { position: 'asc' } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: await Promise.all(
        items.map((product) => this.withSignedMedia(product)),
      ),
      page,
      limit,
      total,
    };
  }

  async findAll(query: ListProductsQueryDto) {
    return this.findProducts(query, true);
  }

  async findActives(query: ListProductsQueryDto) {
    return this.findProducts(query, false);
  }

  async findOne(id: string, includeInactive = false) {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        ...(includeInactive ? {} : { status: 'ACTIVE', stock: { gt: 0 } }),
      },
      include: { media: { orderBy: { position: 'asc' } } },
    });

    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }

    return this.withSignedMedia(product);
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id, true);

    const product = await this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.price !== undefined && {
          price: new Prisma.Decimal(dto.price),
        }),
      },
      include: { media: { orderBy: { position: 'asc' } } },
    });

    return this.withSignedMedia(product);
  }

  async uploadMedia(id: string, file: Express.Multer.File, position: number) {
    await this.findOne(id, true);

    if (!file?.buffer?.length) {
      throw new BadRequestException('Nenhum arquivo válido foi enviado.');
    }

    const signatureValidator = MEDIA_SIGNATURES[file.mimetype];
    if (!signatureValidator) {
      throw new BadRequestException(
        'Use imagens JPEG, PNG ou WebP e vídeos MP4, MOV ou WebM.',
      );
    }

    const isVideo = file.mimetype.startsWith('video/');
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    if (file.size > maxSize) {
      throw new BadRequestException(
        `O arquivo excede o limite de ${isVideo ? 50 : 8} MB.`,
      );
    }

    if (!signatureValidator(file.buffer)) {
      throw new BadRequestException(
        'O conteúdo do arquivo não corresponde ao formato informado.',
      );
    }

    if (!Number.isInteger(position) || position < 0) {
      throw new BadRequestException('Posição da mídia inválida.');
    }

    const mediaCount = await this.prisma.productMedia.count({
      where: { productId: id },
    });
    if (mediaCount >= MAX_MEDIA_FILES) {
      throw new BadRequestException(
        `Um produto pode ter no máximo ${MAX_MEDIA_FILES} mídias.`,
      );
    }
    if (position !== mediaCount) {
      throw new BadRequestException(
        'Novas mídias devem ser adicionadas ao final da lista.',
      );
    }

    const bucket = this.supabase.getProductMediaBucket();
    const storage = this.supabase.getClient().storage.from(bucket);
    const safeFileName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${id}/${randomUUID()}-${safeFileName}`;
    const { data, error } = await storage.upload(path, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

    if (error) {
      throw new InternalServerErrorException(
        `Erro ao enviar arquivo para o Supabase: ${error.message}`,
      );
    }

    try {
      const signedUrl = await this.supabase.createProductMediaUrl(data.path);
      const media = await this.prisma.productMedia.create({
        data: {
          url: signedUrl,
          storagePath: data.path,
          mediaType: isVideo ? 'VIDEO' : 'IMAGE',
          mimeType: file.mimetype,
          sizeBytes: file.size,
          position,
          productId: id,
        },
      });
      return media;
    } catch (error) {
      try {
        const { error: cleanupError } = await storage.remove([data.path]);
        if (cleanupError) {
          console.error(
            `Could not remove orphaned product media ${data.path}.`,
            cleanupError,
          );
        }
      } catch (cleanupError) {
        console.error(
          `Could not remove orphaned product media ${data.path}.`,
          cleanupError,
        );
      }

      throw error;
    }
  }

  async reorderMedia(id: string, dto: ReorderMediaDto) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { media: { orderBy: { position: 'asc' } } },
    });

    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }

    const currentIds = product.media.map((media) => media.id);
    if (dto.mediaIds.length !== currentIds.length) {
      throw new BadRequestException(
        'É necessário informar todas as mídias do produto.',
      );
    }

    const currentIdsSet = new Set(currentIds);
    const requestedIdsSet = new Set(dto.mediaIds);
    if (requestedIdsSet.size !== dto.mediaIds.length) {
      throw new BadRequestException(
        'Não é permitido informar a mesma mídia mais de uma vez.',
      );
    }
    if (dto.mediaIds.some((mediaId) => !currentIdsSet.has(mediaId))) {
      throw new BadRequestException(
        'Uma ou mais mídias não pertencem ao produto.',
      );
    }

    await this.prisma.$transaction(async (transaction) => {
      for (let index = 0; index < currentIds.length; index += 1) {
        await transaction.productMedia.update({
          where: { id: currentIds[index] },
          data: { position: -(index + 1) },
        });
      }
      for (let index = 0; index < dto.mediaIds.length; index += 1) {
        await transaction.productMedia.update({
          where: { id: dto.mediaIds[index] },
          data: { position: index },
        });
      }
    });

    const media = await this.prisma.productMedia.findMany({
      where: { productId: id },
      orderBy: { position: 'asc' },
    });
    return Promise.all(media.map((item) => this.withSignedMediaUrl(item)));
  }

  async deleteMedia(id: string, mediaId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { media: { orderBy: { position: 'asc' } } },
    });

    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }

    const mediaToDelete = product.media.find((media) => media.id === mediaId);
    if (!mediaToDelete) {
      throw new NotFoundException('Mídia não encontrada.');
    }

    const remainingMedia = product.media.filter(
      (media) => media.id !== mediaId,
    );
    const storage = this.supabase
      .getClient()
      .storage.from(this.supabase.getProductMediaBucket());
    await this.prisma.$transaction(async (transaction) => {
      await transaction.productMedia.delete({ where: { id: mediaId } });

      for (let index = 0; index < remainingMedia.length; index += 1) {
        await transaction.productMedia.update({
          where: { id: remainingMedia[index].id },
          data: { position: -(index + 1) },
        });
      }

      for (let index = 0; index < remainingMedia.length; index += 1) {
        await transaction.productMedia.update({
          where: { id: remainingMedia[index].id },
          data: { position: index },
        });
      }
    });

    const { error } = await storage.remove([mediaToDelete.storagePath]);
    if (error) {
      console.error(
        `Could not remove deleted product media ${mediaToDelete.storagePath}.`,
        error,
      );
      throw new InternalServerErrorException(
        'A mídia foi removida do catálogo, mas não foi possível limpar o arquivo do armazenamento.',
      );
    }

    return { id: mediaId };
  }

  private async withSignedMediaUrl<
    T extends { storagePath: string; url: string },
  >(media: T) {
    return {
      ...media,
      url: await this.supabase.createProductMediaUrl(media.storagePath),
    };
  }

  private async withSignedMedia<
    T extends { media: Array<{ storagePath: string; url: string }> },
  >(product: T) {
    return {
      ...product,
      media: await Promise.all(
        product.media.map((media) => this.withSignedMediaUrl(media)),
      ),
    };
  }
}
