import type { FastifyInstance } from 'fastify';
import { successResponse } from '../contracts/api.js';
import { requirePermission } from '../shared/auth.js';
import { PlatformError } from '../shared/errors.js';
import { analyticsController } from './analytics-controller.js';

const ANALYTICS_READ = 'analytics:read';

/**
 * Creator Analytics Center routes. GET only, authenticated, and permission-checked.
 * Returns structured JSON via the shared API envelope.
 */
export function registerAnalyticsRoutes(app: FastifyInstance, enableMockFixtures = false): void {
  const assertAvailable = () => { if (!enableMockFixtures) throw new PlatformError(503, 'ANALYTICS_DATA_UNAVAILABLE', 'Verified creator analytics is not connected.', true); };
  app.get('/api/v1/analytics/summary', async (request) => {
    requirePermission(request, ANALYTICS_READ);
    assertAvailable();
    return successResponse(await analyticsController.getSummary(), request.correlationId);
  });

  app.get('/api/v1/analytics/trends', async (request) => {
    requirePermission(request, ANALYTICS_READ);
    assertAvailable();
    return successResponse(await analyticsController.getTrends(), request.correlationId);
  });

  app.get('/api/v1/analytics/performance', async (request) => {
    requirePermission(request, ANALYTICS_READ);
    assertAvailable();
    return successResponse(await analyticsController.getPerformance(), request.correlationId);
  });

  app.get<{ Querystring: { range?: 'week' | 'month'; channel?: string } }>('/api/v1/analytics/overview', async (request) => {
    requirePermission(request, ANALYTICS_READ);
    assertAvailable();
    if (request.query.range !== undefined && !['week', 'month'].includes(request.query.range)) throw new PlatformError(400, 'INVALID_ANALYTICS_RANGE', 'A supported analytics range is required.');
    return successResponse(
      await analyticsController.getOverview(request.query.channel, request.query.range),
      request.correlationId,
    );
  });
}