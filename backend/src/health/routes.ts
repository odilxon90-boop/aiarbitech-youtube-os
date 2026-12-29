import type { FastifyInstance } from 'fastify';
import { successResponse } from '../contracts/api.js';
import type { EnvironmentConfig } from '../config/environment.js';

export function registerHealthRoutes(app: FastifyInstance, config: EnvironmentConfig): void {
  app.get('/api/v1/health', async (request) =>
    successResponse(
      {
        status: 'ALIVE',
        platformId: 'PLATFORM_YOUTUBE_OS',
        timestamp: new Date().toISOString(),
      },
      request.correlationId,
    ),
  );

  app.get('/api/v1/health/live', async (request) =>
    successResponse(
      {
        status: 'ALIVE',
        platformId: 'PLATFORM_YOUTUBE_OS',
        timestamp: new Date().toISOString(),
      },
      request.correlationId,
    ),
  );

  app.get('/api/v1/health/ready', async (request, reply) => {
    const mockOnly = config.NODE_ENV === 'test';
    // There is no mounted, verified database/session durability readiness
    // probe. Configuration presence alone does not prove service readiness.
    if (!mockOnly) reply.code(503);
    return successResponse(
      {
        status: mockOnly ? 'READY' : 'NOT_READY',
        readinessScope: mockOnly ? 'FOUNDATION_TEST_ONLY' : 'DEPENDENCIES_UNVERIFIED',
        mockOnly,
        productionReady: false,
        checks: {
          environment: 'VALID',
          database: 'NOT_VERIFIED',
          platformManifest: 'NOT_VERIFIED',
          globalEcosystem: config.GLOBAL_ECOSYSTEM_BASE_URL ? 'NOT_VERIFIED' : 'NOT_CONFIGURED',
        },
      },
      request.correlationId,
    );
  });
}
