import { FavoritesService } from './favorites.service';
import { PrismaService } from '../prisma/prisma.service';

describe('FavoritesService', () => {
  let service: FavoritesService;
  const prisma = {
    user: {
      findUnique: jest.fn(),
    },
    product: {
      findFirst: jest.fn(),
    },
    favorite: {
      upsert: jest.fn(),
      deleteMany: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
    prisma.product.findFirst.mockResolvedValue({ id: 'product-1' });
    service = new FavoritesService(prisma as unknown as PrismaService);
  });

  it('adds a favorite using the user/product unique key', async () => {
    const favorite = {
      id: 'favorite-1',
      userId: 'user-1',
      productId: 'product-1',
    };
    prisma.favorite.upsert.mockResolvedValue(favorite);

    await expect(service.add('clerk-user-1', 'product-1')).resolves.toEqual(
      favorite,
    );
    expect(prisma.favorite.upsert).toHaveBeenCalledWith({
      where: {
        userId_productId: { userId: 'user-1', productId: 'product-1' },
      },
      create: { userId: 'user-1', productId: 'product-1' },
      update: {},
    });
  });

  it('removes a favorite by product id', async () => {
    prisma.favorite.deleteMany.mockResolvedValue({ count: 1 });

    await expect(
      service.remove('clerk-user-1', 'product-1'),
    ).resolves.toEqual({ success: true });
    expect(prisma.favorite.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', productId: 'product-1' },
    });
  });

  it('returns whether the product is favorited', async () => {
    prisma.favorite.findUnique.mockResolvedValue({ id: 'favorite-1' });

    await expect(
      service.hasFavorite('clerk-user-1', 'product-1'),
    ).resolves.toEqual({ isFavorite: true });
    expect(prisma.favorite.findUnique).toHaveBeenCalledWith({
      where: {
        userId_productId: { userId: 'user-1', productId: 'product-1' },
      },
      select: { id: true },
    });
  });
});
