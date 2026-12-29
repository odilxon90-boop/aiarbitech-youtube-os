import type { FastifyInstance } from 'fastify';
import { PlatformError } from '../shared/platform-error.js';
import { requireAuthenticated } from '../auth/auth.middleware.js';
import { successResponse } from '../contracts/api.js';
import { MonetizationService } from './monetization-service.js';

function parseWithdrawal(body: unknown) {
  const input = body as { amountUsdCents?: unknown; destinationAddress?: unknown; twoFactorConfirmed?: unknown } | null;
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      !Number.isSafeInteger(input.amountUsdCents) || Number(input.amountUsdCents) <= 0 ||
      typeof input.destinationAddress !== 'string' || input.destinationAddress.length > 128 ||
      (input.twoFactorConfirmed !== undefined && typeof input.twoFactorConfirmed !== 'boolean')) {
    throw new PlatformError(400, 'INVALID_WITHDRAWAL', 'A bounded sandbox withdrawal request is required.');
  }
  return { amountUsdCents: Number(input.amountUsdCents), destinationAddress: input.destinationAddress.trim(),
    twoFactorConfirmed: input.twoFactorConfirmed === true };
}

export function registerMonetizationRoutes(app: FastifyInstance, enableMockFixtures = false): void {
  const service = new MonetizationService(enableMockFixtures);
  const requireFixture = () => {
    if (!enableMockFixtures) throw new PlatformError(503, 'MCN_SETTLEMENT_NOT_VERIFIED',
      'Monetization and settlement are not verified; no financial operation was performed.');
  };
  app.get('/api/v1/monetization/status', async (request) => {
    const claims = requireAuthenticated(request);
    requireFixture();
    return successResponse(await service.status(claims.sub), request.correlationId);
  });
  app.get('/api/v1/monetization/withdrawals', async (request) => {
    const claims = requireAuthenticated(request);
    requireFixture();
    return successResponse({ mockOnly: true, realMoneyMovement: false, withdrawals: service.history(claims.sub), auditEvents: service.audits(claims.sub) }, request.correlationId);
  });
  app.post<{ Body: unknown }>('/api/v1/monetization/withdrawals', async (request) => {
    const claims = requireAuthenticated(request);
    requireFixture();
    const input = parseWithdrawal(request.body);
    return successResponse(await service.request({ ...input, userId: claims.sub }), request.correlationId);
  });
}
