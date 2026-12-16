import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../../generated/prisma/client';
import { ClerkService } from './clerk.service';
import { ConfigService } from '@nestjs/config';
import { Env } from '../config/config.validation';

@Injectable()
export class ClerkAuthGuard implements CanActivate {
  constructor(
    private readonly clerk: ClerkService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: User; authUserId?: string }>();

    if (
      this.config.get('NODE_ENV', { infer: true }) !== 'production' &&
      this.config.get('DEV_AUTH_BYPASS', { infer: true })
    ) {
      req.user = {
        id: 'dev-admin',
        authUserId: 'dev-admin',
        role: 'ADMIN',
        active: true,
        name: 'Dev Admin',
      } as User;
      req.authUserId = req.user.authUserId;
      return true;
    }

    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Token ausente.');
    }

    req.user = await this.clerk.authenticate(token);
    req.authUserId = req.user.authUserId;
    return true;
  }
}
