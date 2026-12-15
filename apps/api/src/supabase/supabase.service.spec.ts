import { Test, TestingModule } from '@nestjs/testing';
import { SupabaseService } from './supabase.service';

describe('SupabaseService', () => {
  let service: SupabaseService;
  const originalUrl = process.env.SUPABASE_URL;
  const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalLegacyKey = process.env.SUPABASE_KEY;
  const originalBucket = process.env.SUPABASE_PRODUCT_MEDIA_BUCKET;
  const originalLegacyBucket = process.env.SUPABASE_BUCKET;

  beforeEach(async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_KEY;
    delete process.env.SUPABASE_PRODUCT_MEDIA_BUCKET;
    delete process.env.SUPABASE_BUCKET;
    const module: TestingModule = await Test.createTestingModule({
      providers: [SupabaseService],
    }).compile();

    service = module.get<SupabaseService>(SupabaseService);
  });

  afterAll(() => {
    if (originalUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
    if (originalLegacyKey === undefined) delete process.env.SUPABASE_KEY;
    else process.env.SUPABASE_KEY = originalLegacyKey;
    if (originalBucket === undefined) {
      delete process.env.SUPABASE_PRODUCT_MEDIA_BUCKET;
    } else {
      process.env.SUPABASE_PRODUCT_MEDIA_BUCKET = originalBucket;
    }
    if (originalLegacyBucket === undefined) delete process.env.SUPABASE_BUCKET;
    else process.env.SUPABASE_BUCKET = originalLegacyBucket;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('reports missing storage configuration when a client is requested', () => {
    expect(() => service.getClient()).toThrow(
      'Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_KEY)',
    );
  });

  it('uses the configured default product media bucket', () => {
    expect(service.getProductMediaBucket()).toBe('product-media');
  });

  it('accepts SUPABASE_KEY as a compatibility alias', () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_KEY = 'server-storage-key';

    expect(service.getClient()).toBeDefined();
  });

  it('accepts SUPABASE_BUCKET as a compatibility alias', () => {
    process.env.SUPABASE_BUCKET = 'custom-media';

    expect(service.getProductMediaBucket()).toBe('custom-media');
  });

  it('creates a temporary URL for private product media', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_KEY = 'server-storage-key';
    const createSignedUrl = jest.fn().mockResolvedValue({
      data: { signedUrl: 'https://example.supabase.co/signed-media' },
      error: null,
    });
    jest.spyOn(service, 'getClient').mockReturnValue({
      storage: { from: () => ({ createSignedUrl }) },
    } as never);

    await expect(
      service.createProductMediaUrl('products/image.jpeg'),
    ).resolves.toBe('https://example.supabase.co/signed-media');
    expect(createSignedUrl).toHaveBeenCalledWith(
      'products/image.jpeg',
      60 * 60,
    );
  });

  it('reports errors when a temporary media URL cannot be created', async () => {
    const createSignedUrl = jest.fn().mockResolvedValue({
      data: null,
      error: new Error('Object not found'),
    });
    jest.spyOn(service, 'getClient').mockReturnValue({
      storage: { from: () => ({ createSignedUrl }) },
    } as never);

    await expect(
      service.createProductMediaUrl('products/missing.jpeg'),
    ).rejects.toThrow('Não foi possível gerar uma URL temporária');
  });
});
