import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { createClerkClient } from '@clerk/backend';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';

@Injectable()
export class UsersService {
  private readonly clerk;
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.clerk = createClerkClient({
      secretKey: this.config.getOrThrow<string>('CLERK_SECRET_KEY'),
    });
  }

  async create(dto: CreateUserDto) {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: dto.username },
          { email: dto.email },
          ...(dto.cellphone ? [{ cellphone: dto.cellphone }] : []),
        ],
      },
    });

    if (existingUser) {
      throw new ConflictException('Username, email ou celular já está em uso.');
    }

    let clerkUser;

    try {
      clerkUser = await this.clerk.users.createUser({
        username: dto.username,
        firstName: dto.name,
        emailAddress: [dto.email],
        ...(dto.cellphone ? { phoneNumber: [dto.cellphone] } : {}),
      });
    } catch (error) {
      console.error('Erro ao criar usuário no Clerk: ', error);

      throw new InternalServerErrorException(
        'Não foi possível criar o usuário no Clerk.',
      );
    }

    try {
      return await this.prisma.user.create({
        data: {
          authProvider: 'clerk',
          authUserId: clerkUser.id,
          username: dto.username,
          name: dto.name,
          email: dto.email,
          cellphone: dto.cellphone,
          birthday: dto.birthday
            ? new Date(`${dto.birthday}T00:00:00.000Z`)
            : null,
        },
      });
    } catch (error) {
      console.error('Erro ao criar usuário no Prisma:', error);

      try {
        await this.clerk.users.deleteUser(clerkUser.id);
      } catch (deleteError) {
        console.error('Erro ao remover usuário do Clerk:', deleteError);
      }

      throw new InternalServerErrorException(
        'Não foi possível finalizar o cadastro do usuário.',
      );
    }
  }

  async findAll(dto: ListUsersQueryDto) {
    const { search, role, active, page, limit } = dto;

    const where = {
      ...(role ? { role } : {}),
      ...(active !== undefined ? { active } : {}),
      ...(search
        ? {
            OR: [
              {
                username: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                name: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                cellphone: {
                  contains: search,
                },
              },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          name: true,
          email: true,
          cellphone: true,
          role: true,
          active: true,
          birthday: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }
}
