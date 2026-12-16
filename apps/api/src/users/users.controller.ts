import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../../generated/prisma/client';

import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { Roles } from '../clerk/roles.decorator';
import { RolesGuard } from '../clerk/roles.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get('me')
  @UseGuards(ClerkAuthGuard)
  getCurrentUser(@Req() request: Request & { user: User }) {
    return {
      id: request.user.id,
      role: request.user.role,
    };
  }

  @Get()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  findAll(@Query() dto: ListUsersQueryDto) {
    return this.usersService.findAll(dto);
  }
}
