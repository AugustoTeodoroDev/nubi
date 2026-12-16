import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CarouselService } from './carousel.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { UpdateCarouselDto } from './dto/update-carousel.dto';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { Roles } from '../clerk/roles.decorator';
import { RolesGuard } from '../clerk/roles.guard';

@Controller('carousel')
export class CarouselController {
  constructor(private readonly service: CarouselService) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Post()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  upload(@UploadedFiles() files: Express.Multer.File[]) {
    return this.service.upload(files);
  }

  @Put()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  reorder(@Body() dto: UpdateCarouselDto) {
    return this.service.update(dto);
  }

  @Delete(':id')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
