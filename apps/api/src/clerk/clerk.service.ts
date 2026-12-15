import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyToken } from '@clerk/backend';
import { PrismaService } from '../prisma/prisma.service';

const AUTH_PROVIDER = 'clerk';

@Injectable()
export class ClerkService {
  private readonly secretKey: string;
  private readonly authorizedParties?: string[];

  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.secretKey = config.getOrThrow<string>('CLERK_SECRET_KEY');

    const parties = (
      config.get<string>('CLERK_AUTHORIZED_PARTIES') ??
      config.get<string>('WEB_ORIGIN', '')
    )
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    this.authorizedParties = parties.length ? parties : undefined;
  }

  /** Valida o JWT e devolve o usuário do banco. Lança 401 se falhar. */
  async authenticate(token: string) {
    const clerkUserId = await this.verify(token);

    const user = await this.prisma.user.findUnique({
      where: {
        authProvider_authUserId: {
          authProvider: AUTH_PROVIDER,
          authUserId: clerkUserId,
        },
      },
    });

    if (!user || !user.active) {
      throw new UnauthorizedException('Usuário não encontrado ou inativo.');
    }
    return user;
  }

  /**
   * Único ponto que usa @clerk/backend.
   * Se trocar de provedor, só este método muda.
   */
  private async verify(token: string): Promise<string> {
    try {
      // O retorno varia entre majors: payload direto ou { data, errors }
      const result: any = await verifyToken(token, {
        secretKey: this.secretKey,
        authorizedParties: this.authorizedParties,
      });
      if (result?.errors?.length) throw new Error('invalid token');

      const sub = (result?.data ?? result)?.sub;
      if (!sub) throw new Error('missing sub');
      return sub as string;
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }
  }
}
