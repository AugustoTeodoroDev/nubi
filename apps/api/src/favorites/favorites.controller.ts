import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { FavoritesService } from './favorites.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';

@Controller('favorites')
@UseGuards(ClerkAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post(':productId')
  add(
    @Req() request: { authUserId: string },
    @Param('productId') productId: string,
  ) {
    return this.favoritesService.add(request.authUserId, productId);
  }

  @Delete(':productId')
  remove(
    @Req() request: { authUserId: string },
    @Param('productId') productId: string,
  ) {
    return this.favoritesService.remove(request.authUserId, productId);
  }

  @Get()
  list(@Req() request: { authUserId: string }) {
    return this.favoritesService.list(request.authUserId);
  }

  @Get(':productId')
  hasFavorite(
    @Req() request: { authUserId: string },
    @Param('productId') productId: string,
  ) {
    return this.favoritesService.hasFavorite(request.authUserId, productId);
  }
}
