import { Test, TestingModule } from '@nestjs/testing';
import { FavoritesController } from './favorites.controller';
import { FavoritesService } from './favorites.service';

describe('FavoritesController', () => {
  let controller: FavoritesController;
  const favoritesService = {
    add: jest.fn(),
    remove: jest.fn(),
    list: jest.fn(),
    hasFavorite: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FavoritesController],
      providers: [
        { provide: FavoritesService, useValue: favoritesService },
      ],
    }).compile();

    controller = module.get<FavoritesController>(FavoritesController);
  });

  it('checks favorites for the requested product', () => {
    favoritesService.hasFavorite.mockReturnValue({ isFavorite: true });

    expect(
      controller.hasFavorite({ authUserId: 'clerk-user-1' }, 'product-1'),
    ).toEqual({ isFavorite: true });
    expect(favoritesService.hasFavorite).toHaveBeenCalledWith(
      'clerk-user-1',
      'product-1',
    );
  });
});
