import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  private async getUser(authUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        authProvider_authUserId: {
          authProvider: 'clerk',
          authUserId,
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado no banco.');
    }

    return user;
  }

  async add(authUserId: string, productId: string) {
    const user = await this.getUser(authUserId);

    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        status: 'ACTIVE',
      },
      select: {
        id: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }

    return this.prisma.favorite.upsert({
      where: {
        userId_productId: {
          userId: user.id,
          productId,
        },
      },
      create: {
        userId: user.id,
        productId,
      },
      update: {},
    });
  }

  async remove(authUserId: string, productId: string) {
    const user = await this.getUser(authUserId);

    await this.prisma.favorite.deleteMany({
      where: {
        userId: user.id,
        productId,
      },
    });

    return { success: true };
  }

  async list(authUserId: string) {
    const user = await this.getUser(authUserId);

    return this.prisma.favorite.findMany({
      where: {
        userId: user.id,
      },
      include: {
        product: {
          include: {
            media: {
              orderBy: {
                position: 'asc',
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async hasFavorite(authUserId: string, productId: string) {
    const user = await this.getUser(authUserId);

    const favorite = await this.prisma.favorite.findUnique({
      where: {
        userId_productId: {
          userId: user.id,
          productId,
        },
      },
      select: {
        id: true,
      },
    });

    return { isFavorite: Boolean(favorite) };
  }
}
