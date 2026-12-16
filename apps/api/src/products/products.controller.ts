import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CreateProductDto } from './dto/create-product.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { ReorderMediaDto } from './dto/reorder-media.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { Roles } from '../clerk/roles.decorator';
import { RolesGuard } from '../clerk/roles.guard';

const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('all')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  findAll(@Query() query: ListProductsQueryDto) {
    return this.productsService.findAll(query);
  }

  @Get('actives')
  findActives(@Query() query: ListProductsQueryDto) {
    return this.productsService.findActives(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Post(':id/images')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_SIZE },
    }),
  )
  uploadMedia(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('position') position?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo foi enviado.');
    }

    if (position === undefined || position.trim() === '') {
      throw new BadRequestException('Posição da mídia inválida.');
    }

    const mediaPosition = Number(position);
    if (!Number.isInteger(mediaPosition) || mediaPosition < 0) {
      throw new BadRequestException('Posição da mídia inválida.');
    }

    return this.productsService.uploadMedia(id, file, mediaPosition);
  }

  @Patch(':id/images/reorder')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  reorderImages(@Param('id') id: string, @Body() dto: ReorderMediaDto) {
    return this.productsService.reorderMedia(id, dto);
  }

  @Delete(':id/images/:mediaId')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  deleteMedia(@Param('id') id: string, @Param('mediaId') mediaId: string) {
    return this.productsService.deleteMedia(id, mediaId);
  }
}
