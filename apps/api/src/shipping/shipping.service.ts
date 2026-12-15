import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CalculateShippingDto } from './dto/calculate-shipping.dto';
import {
  MelhorEnvioAuthenticationError,
  MelhorEnvioProvider,
} from './providers/melhor-envio.provider';
import {
  OAuthTokenResponse,
  ShippingQuote,
} from './providers/shipping-provider.interface';

const CREDENTIAL_ID = 'melhor-envio';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const TOKEN_REFRESH_MARGIN_MS = 60 * 1000;

@Injectable()
export class ShippingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: MelhorEnvioProvider,
    private readonly config: ConfigService,
  ) {}

  async createAuthorizationUrl(): Promise<{ url: string }> {
    this.encryptionKey();
    const state = randomBytes(32).toString('hex');
    const url = this.provider.getAuthorizationUrl(state);
    const expiresAt = new Date(Date.now() + OAUTH_STATE_TTL_MS);
    const stateHash = this.hash(state);

    await this.prisma.shippingOAuthState.deleteMany({
      where: { expiresAt: { lte: new Date() } },
    });
    await this.prisma.shippingOAuthState.create({
      data: { stateHash, expiresAt },
    });

    return { url };
  }

  async completeAuthorization(code: string, state: string): Promise<void> {
    const stateHash = this.hash(state);
    const consumed = await this.prisma.shippingOAuthState.deleteMany({
      where: { stateHash, expiresAt: { gt: new Date() } },
    });
    if (consumed.count !== 1) {
      throw new BadRequestException(
        'A autorização expirou ou não é válida. Inicie o processo novamente.',
      );
    }

    const tokens = await this.provider.exchangeAuthorizationCode(code);
    if (!tokens.refreshToken) {
      throw new BadGatewayException(
        'O Melhor Envio não retornou o token necessário para renovar a autorização.',
      );
    }

    await this.saveTokens(tokens, tokens.refreshToken);
  }

  async getMelhorEnvioStatus() {
    const credential = await this.prisma.melhorEnvioCredential.findUnique({
      where: { id: 'melhor-envio' },
      select: {
        expiresAt: true,
      },
    });

    return {
      connected: Boolean(credential),
      expiresAt: credential?.expiresAt ?? null,
    };
  }

  async calculate(dto: CalculateShippingDto): Promise<ShippingQuote[]> {
    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, status: 'ACTIVE' },
      select: {
        id: true,
        price: true,
        stock: true,
        weight: true,
        height: true,
        width: true,
        length: true,
      },
    });

    if (!product || product.stock < dto.quantity) {
      throw new NotFoundException(
        'Produto indisponível para a quantidade informada.',
      );
    }
    if (
      product.weight === null ||
      product.height === null ||
      product.width === null ||
      product.length === null
    ) {
      throw new BadRequestException(
        'As dimensões e o peso deste produto ainda não foram cadastrados.',
      );
    }

    const shippingProduct = {
      id: product.id,
      width: Number(product.width),
      height: Number(product.height),
      length: Number(product.length),
      weight: Number(product.weight),
      insuranceValue: Number(product.price),
      quantity: dto.quantity,
    };

    const credential = await this.getCredential();
    const accessToken = await this.getValidAccessToken(credential);
    let quotes: ShippingQuote[];

    try {
      quotes = await this.provider.calculate(accessToken, dto.postalCode, [
        shippingProduct,
      ]);
    } catch (error) {
      if (!(error instanceof MelhorEnvioAuthenticationError)) throw error;

      const refreshed = await this.refreshCredential(
        this.decrypt(credential.refreshToken),
      );
      try {
        quotes = await this.provider.calculate(
          refreshed.accessToken,
          dto.postalCode,
          [shippingProduct],
        );
      } catch (retryError) {
        if (retryError instanceof MelhorEnvioAuthenticationError) {
          throw new ServiceUnavailableException(
            'A autorização do Melhor Envio foi revogada. Conecte a conta novamente.',
          );
        }
        throw retryError;
      }
    }

    return quotes.sort((left, right) => left.price - right.price);
  }

  private async getCredential() {
    const credential = await this.prisma.melhorEnvioCredential.findUnique({
      where: { id: CREDENTIAL_ID },
    });
    if (!credential) {
      throw new ServiceUnavailableException(
        'A integração com o Melhor Envio ainda não foi autorizada.',
      );
    }
    return credential;
  }

  private async getValidAccessToken(credential: {
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
  }) {
    if (credential.expiresAt.getTime() > Date.now() + TOKEN_REFRESH_MARGIN_MS) {
      return this.decrypt(credential.accessToken);
    }

    return (await this.refreshCredential(this.decrypt(credential.refreshToken)))
      .accessToken;
  }

  private async refreshCredential(refreshToken: string) {
    const tokens = await this.provider.refreshAccessToken(refreshToken);
    await this.saveTokens(tokens, tokens.refreshToken ?? refreshToken);
    return tokens;
  }

  private async saveTokens(
    tokens: OAuthTokenResponse,
    refreshToken: string,
  ): Promise<void> {
    const data = {
      accessToken: this.encrypt(tokens.accessToken),
      refreshToken: this.encrypt(refreshToken),
      expiresAt: new Date(Date.now() + tokens.expiresIn * 1000),
    };

    await this.prisma.melhorEnvioCredential.upsert({
      where: { id: CREDENTIAL_ID },
      create: { id: CREDENTIAL_ID, ...data },
      update: data,
    });
  }

  private hash(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private encryptionKey(): Buffer {
    const encodedKey = this.config
      .getOrThrow<string>('MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY')
      .trim();
    const key = Buffer.from(encodedKey, 'base64');
    if (key.length !== 32) {
      throw new ServiceUnavailableException(
        'Configure MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY com uma chave base64 de 32 bytes.',
      );
    }
    return key;
  }

  private encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey(), iv);
    const ciphertext = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);

    return [
      iv.toString('base64'),
      cipher.getAuthTag().toString('base64'),
      ciphertext.toString('base64'),
    ].join('.');
  }

  private decrypt(value: string): string {
    const [encodedIv, encodedTag, encodedCiphertext] = value.split('.');
    if (!encodedIv || !encodedTag || !encodedCiphertext) {
      throw new ServiceUnavailableException(
        'As credenciais armazenadas do Melhor Envio estão inválidas.',
      );
    }

    try {
      const decipher = createDecipheriv(
        'aes-256-gcm',
        this.encryptionKey(),
        Buffer.from(encodedIv, 'base64'),
      );
      decipher.setAuthTag(Buffer.from(encodedTag, 'base64'));
      return Buffer.concat([
        decipher.update(Buffer.from(encodedCiphertext, 'base64')),
        decipher.final(),
      ]).toString('utf8');
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException(
        'Não foi possível descriptografar as credenciais do Melhor Envio.',
      );
    }
  }
}
