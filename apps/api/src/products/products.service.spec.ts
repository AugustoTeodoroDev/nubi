import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { SupabaseService } from '../supabase/supabase.service';

describe('ProductsService', () => {
  let service: ProductsService;
  const prisma = {
    product: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    productMedia: {
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const supabase = {
    getClient: jest.fn(),
    getProductMediaBucket: jest.fn(() => 'product-media'),
    createProductMediaUrl: jest.fn((storagePath: string) =>
      Promise.resolve(`https://example.supabase.co/signed/${storagePath}`),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: prisma },
        { provide: SupabaseService, useValue: supabase },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns paginated products with the public catalog filters', async () => {
    prisma.product.findMany.mockResolvedValueOnce([]);
    prisma.product.count.mockResolvedValueOnce(0);

    await expect(
      service.findAll({ q: 'camera', page: 2, limit: 20 }),
    ).resolves.toEqual({ items: [], page: 2, limit: 20, total: 0 });
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'ACTIVE',
          stock: { gt: 0 },
          OR: [
            { name: { contains: 'camera', mode: 'insensitive' } },
            { sku: { contains: 'camera', mode: 'insensitive' } },
          ],
        },
        skip: 20,
        take: 20,
      }),
    );
    expect(prisma.product.count).toHaveBeenCalledWith({
      where: {
        status: 'ACTIVE',
        stock: { gt: 0 },
        OR: [
          { name: { contains: 'camera', mode: 'insensitive' } },
          { sku: { contains: 'camera', mode: 'insensitive' } },
        ],
      },
    });
  });

  it('caps the requested page size', async () => {
    prisma.product.findMany.mockResolvedValueOnce([]);
    prisma.product.count.mockResolvedValueOnce(0);

    await service.findAll({ page: 1, limit: 100 }, true);

    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 48, where: {} }),
    );
  });

  it('returns signed URLs for media in the product catalog', async () => {
    prisma.product.findMany.mockResolvedValueOnce([
      {
        id: 'product-1',
        media: [
          {
            id: 'media-1',
            storagePath: 'product-1/image.jpeg',
            url: 'https://example.supabase.co/storage/public/image.jpeg',
          },
        ],
      },
    ]);
    prisma.product.count.mockResolvedValueOnce(1);

    const result = await service.findAll({ page: 1, limit: 24 });

    expect(result.items[0].media[0].url).toBe(
      'https://example.supabase.co/signed/product-1/image.jpeg',
    );
    expect(supabase.createProductMediaUrl).toHaveBeenCalledWith(
      'product-1/image.jpeg',
    );
  });

  it('removes media from storage and compacts the remaining positions', async () => {
    const media = [
      { id: 'media-1', storagePath: 'product-1/one.jpeg' },
      { id: 'media-2', storagePath: 'product-1/two.jpeg' },
      { id: 'media-3', storagePath: 'product-1/three.jpeg' },
    ];
    const remove = jest.fn().mockResolvedValue({ error: null });
    prisma.product.findUnique.mockResolvedValueOnce({ media });
    prisma.$transaction.mockImplementationOnce(
      async (callback: (transaction: typeof prisma) => Promise<void>) =>
        callback(prisma),
    );
    supabase.getClient.mockReturnValueOnce({
      storage: { from: () => ({ remove }) },
    });

    await expect(service.deleteMedia('product-1', 'media-2')).resolves.toEqual({
      id: 'media-2',
    });

    expect(prisma.productMedia.delete).toHaveBeenCalledWith({
      where: { id: 'media-2' },
    });
    expect(prisma.productMedia.update).toHaveBeenCalledWith({
      where: { id: 'media-1' },
      data: { position: 0 },
    });
    expect(prisma.productMedia.update).toHaveBeenCalledWith({
      where: { id: 'media-3' },
      data: { position: 1 },
    });
    expect(remove).toHaveBeenCalledWith(['product-1/two.jpeg']);
  });

  it('does not persist media when a signed URL cannot be created', async () => {
    const upload = jest.fn().mockResolvedValue({
      data: { path: 'product-1/new.jpeg' },
      error: null,
    });
    const remove = jest.fn().mockResolvedValue({ error: null });
    prisma.product.findFirst.mockResolvedValueOnce({
      id: 'product-1',
      media: [],
    });
    prisma.productMedia.count.mockResolvedValueOnce(0);
    supabase.getClient.mockReturnValueOnce({
      storage: { from: () => ({ upload, remove }) },
    });
    supabase.createProductMediaUrl.mockRejectedValueOnce(
      new Error('Signing failed'),
    );

    await expect(
      service.uploadMedia(
        'product-1',
        {
          buffer: Buffer.from([0xff, 0xd8, 0xff]),
          mimetype: 'image/jpeg',
          size: 3,
          originalname: 'new.jpeg',
        } as Express.Multer.File,
        0,
      ),
    ).rejects.toThrow('Signing failed');

    expect(prisma.productMedia.create).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith(['product-1/new.jpeg']);
  });
});
