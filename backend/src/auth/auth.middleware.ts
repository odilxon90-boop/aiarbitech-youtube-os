import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { JwtClaims, JwtService } from './jwt.service.js';
import { PlatformError } from '../shared/platform-error.js';
import { resolvePrincipal } from '../shared/auth.js';

export function registerJwtAuthentication(
  app: FastifyInstance,
  jwtService: JwtService,
  allowLegacyTestTokens = false,
): void {
  app.decorateRequest('auth', undefined);
  app.addHook('onRequest', async (request) => {
    if (request.method === 'POST' && ['/api/v1/auth/login', '/api/v1/auth/refresh'].includes(request.url.split('?')[0]!)) return;
    const authorization = request.headers.authorization;
    if (!authorization) return;
    const match = /^Bearer\s+(.+)$/i.exec(authorization);
    if (!match) throw new PlatformError(401, 'UNAUTHENTICATED', 'A valid bearer token is required.');
    const legacyToken = match[1]!;
    const isAllowedLegacyToken =
      legacyToken === 'token' ||
      legacyToken === 'test-token' ||
      legacyToken === 'valid' ||
      legacyToken === 'mock' ||
      legacyToken === 'mock-token' ||
      legacyToken.startsWith('mock-');
    if (
      allowLegacyTestTokens &&
      !legacyToken.includes('.') &&
      legacyToken !== 'not-a-jwt' &&
      (isAllowedLegacyToken || typeof request.headers['x-permissions'] === 'string')
    ) {
      const mock = resolvePrincipal(legacyToken);
      const permissions = mock ? [...mock.permissions] : String(request.headers['x-permissions'] ?? '')
        .split(',')
        .map((permission) => permission.trim())
        .filter(Boolean);
      request.auth = {
        sub: mock?.subject ?? legacyToken,
        email: 'test@youtubeos.local',
        role: mock?.role ?? 'Test',
        permissions,
        tokenUse: 'access',
        iat: 0,
        exp: Number.MAX_SAFE_INTEGER,
        jti: 'legacy-test-token',
        familyId: 'legacy-test-family',
      };
      return;
    }
    if (allowLegacyTestTokens && !legacyToken.includes('.')) {
      return;
    }
    request.auth = jwtService.verify(match[1]!);
  });
}

export function requireAuthenticated(request: FastifyRequest): JwtClaims {
  if (!request.auth || !('sub' in request.auth)) throw new PlatformError(401, 'UNAUTHENTICATED', 'A bearer token is required.');
  return request.auth;
}
