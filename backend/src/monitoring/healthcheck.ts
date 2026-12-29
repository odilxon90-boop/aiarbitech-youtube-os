import type { FastifyInstance } from 'fastify';
import { successResponse } from '../contracts/api.js';
import type { MetricsCollector } from './metrics.js';
import type { CacheWarmingService } from '../cache/warming.service.js';

export function registerMonitoringHealthRoutes(
  app: FastifyInstance,
  _metrics: MetricsCollector,
  cacheWarming: Pick<CacheWarmingService, 'health'>,
  enableMockFixtures = false,
): void {
  app.get('/', async (request) => successResponse({ status: 'ok' }, request.correlationId));
  app.get('/health/db', async (request, reply) => {
    if (!enableMockFixtures) reply.code(503);
    return successResponse({
      status: 'NOT_VERIFIED',
      connectivity: enableMockFixtures ? 'MOCK_CONNECTED' : 'NOT_VERIFIED',
      mockOnly: enableMockFixtures, networkRequestPerformed: false,
    }, request.correlationId);
  });
  app.get('/health/gateway', async (request, reply) => {
    if (!enableMockFixtures) reply.code(503);
    return successResponse({
      status: 'NOT_VERIFIED',
      connectivity: enableMockFixtures ? 'MOCK_CONNECTED' : 'NOT_VERIFIED',
      mockOnly: enableMockFixtures, networkRequestPerformed: false,
    }, request.correlationId);
  });
  app.get('/health/cache', async (request, reply) => {
    // Only synthetic cache warming exists; public monitoring must not query
    // configured production Redis or expose dependency errors/credentials.
    if (!enableMockFixtures) {
      reply.code(503);
      return successResponse({ status: 'NOT_VERIFIED', mockOnly: false, networkRequestPerformed: false }, request.correlationId);
    }
    try {
      const health = await cacheWarming.health();
      if (health.status === 'UNAVAILABLE') reply.code(503);
      return successResponse({
        status: health.status, mockOnly: true,
        warmedItems: health.warmedItems, failedItems: health.failedItems,
        scheduledRefreshes: health.scheduledRefreshes,
        cacheHitRatePercent: health.cacheHitRatePercent,
        ...(health.lastWarmedAt ? { lastWarmedAt: health.lastWarmedAt } : {}),
      }, request.correlationId);
    } catch {
      reply.code(503);
      return successResponse({ status: 'UNAVAILABLE', mockOnly: true }, request.correlationId);
    }
  });
}
