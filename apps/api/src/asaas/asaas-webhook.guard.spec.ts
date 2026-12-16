import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AsaasWebhookGuard } from './asaas-webhook.guard';

describe('AsaasWebhookGuard', () => {
  const request = { get: jest.fn() };
  const config = {
    getOrThrow: jest.fn().mockReturnValue('configured-webhook-token'),
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  let guard: AsaasWebhookGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    config.getOrThrow.mockReturnValue('configured-webhook-token');
    guard = new AsaasWebhookGuard(config as unknown as ConfigService);
  });

  it('accepts a request with the configured Asaas header', () => {
    request.get.mockReturnValue('configured-webhook-token');

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects a missing or incorrect webhook token', () => {
    request.get.mockReturnValue('incorrect-token');

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
