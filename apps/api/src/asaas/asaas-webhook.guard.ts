import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

@Injectable()
export class AsaasWebhookGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const providedToken = request.get('asaas-access-token');
    const expectedToken = this.config.getOrThrow<string>('ASAAS_WEBHOOK_TOKEN');

    if (
      !providedToken ||
      Buffer.byteLength(providedToken) !== Buffer.byteLength(expectedToken) ||
      !timingSafeEqual(Buffer.from(providedToken), Buffer.from(expectedToken))
    ) {
      throw new UnauthorizedException('Token de webhook inválido.');
    }

    return true;
  }
}
