import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';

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

  @Get()
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('ADMIN')
  findAll(@Query() dto: ListUsersQueryDto) {
    return this.usersService.findAll(dto);
  }
}
