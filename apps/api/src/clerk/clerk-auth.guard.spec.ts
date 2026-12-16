import type { ExecutionContext } from '@nestjs/common';
import { ClerkAuthGuard } from './clerk-auth.guard';

describe('ClerkAuthGuard', () => {
  const user = {
    id: 'database-user-id',
    authUserId: 'clerk-user-id',
    active: true,
    role: 'USER',
  };
  let request: {
    headers: { authorization?: string };
    user?: typeof user;
    authUserId?: string;
  };
  let clerk: { authenticate: jest.Mock };
  let config: { get: jest.Mock };
  let guard: ClerkAuthGuard;

  const executionContext = (): ExecutionContext =>
    ({
      switchToHttp: () => ({ getRequest: () => request }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    request = { headers: { authorization: 'Bearer test-token' } };
    clerk = { authenticate: jest.fn().mockResolvedValue(user) };
    config = { get: jest.fn().mockReturnValue('production') };
    guard = new ClerkAuthGuard(clerk as never, config as never);
  });

  it('sets the database user and Clerk ID for existing controller consumers', async () => {
    await expect(guard.canActivate(executionContext())).resolves.toBe(true);

    expect(request.user).toBe(user);
    expect(request.authUserId).toBe(user.authUserId);
  });

  it('sets the Clerk ID in the development authentication bypass', async () => {
    config.get.mockImplementation((key: string) =>
      key === 'NODE_ENV' ? 'development' : true,
    );

    await expect(guard.canActivate(executionContext())).resolves.toBe(true);

    expect(request.authUserId).toBe('dev-admin');
  });
});
