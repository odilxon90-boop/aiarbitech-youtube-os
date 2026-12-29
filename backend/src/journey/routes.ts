import type { FastifyInstance } from 'fastify';
import { requirePermission } from '../auth/permission.middleware.js';
import { successResponse } from '../contracts/api.js';
import { fixtureResponse } from '../shared/fixture-response.js';
import { PlatformError } from '../shared/platform-error.js';

interface AnalyticsSnapshot {
  dateRange: 'week' | 'month';
  channel: string;
  views: number[];
  retentionPercent: number;
  revenue: number;
}

const analyticsSnapshots: readonly AnalyticsSnapshot[] = [
  { dateRange: 'week', channel: 'channel-1', views: [120, 165, 210, 245], retentionPercent: 68, revenue: 420 },
  { dateRange: 'week', channel: 'channel-2', views: [85, 110, 143, 170], retentionPercent: 61, revenue: 280 },
  { dateRange: 'month', channel: 'channel-1', views: [480, 660, 840, 980], retentionPercent: 71, revenue: 1_680 },
];

export function registerJourneyRoutes(app: FastifyInstance, enableMockFixtures = false): void {
  const requireFixture = () => {
    if (!enableMockFixtures) throw new PlatformError(503, 'JOURNEY_DATA_NOT_VERIFIED',
      'Verified creator journey and AI services are not connected.');
  };
  app.get('/api/v1/journey/health', async (request) => successResponse({ status: 'ALIVE' }, request.correlationId));
  app.get('/api/v1/journey/dashboard/summary', async (request) => {
    requirePermission(request, 'dashboard:access');
    requireFixture();
    return fixtureResponse({ creatorScore: 72, activeWorkflows: 2, qualityScore: 91, viewsTrendPercent: 12 }, request.correlationId);
  });
  app.get<{ Querystring: { dateRange?: 'week' | 'month'; range?: 'week' | 'month'; channel?: string } }>('/api/v1/journey/analytics/overview', async (request) => {
    requirePermission(request, 'analytics:access');
    requireFixture();
    const query = request.query ?? {};
    const { dateRange: preferred, range, channel } = query;
    if ((preferred !== undefined && !['week', 'month'].includes(preferred)) ||
        (range !== undefined && !['week', 'month'].includes(range)) ||
        (preferred !== undefined && range !== undefined && preferred !== range) ||
        (channel !== undefined && (typeof channel !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(channel)))) {
      throw new PlatformError(400, 'INVALID_JOURNEY_FILTER', 'A supported journey range and channel are required.');
    }
    const dateRange = preferred ?? range;
    const snapshots = analyticsSnapshots.filter((snapshot) =>
      (!dateRange || snapshot.dateRange === dateRange) &&
      (!channel || snapshot.channel === channel),
    );
    const data = snapshots[0];
    if (!data) {
      throw new PlatformError(404, 'ANALYTICS_DATA_NOT_FOUND', 'No analytics data matches the selected filters.');
    }
    return fixtureResponse(structuredClone(data), request.correlationId);
  });
  app.post<{ Body: { message: string } }>('/api/v1/journey/ai/chat/send', async (request) => {
    requirePermission(request, 'ai:access');
    requireFixture();
    if (typeof request.body?.message !== 'string' || request.body.message.trim().length === 0 || request.body.message.trim().length > 4000) {
      throw new PlatformError(400, 'INVALID_AI_MESSAGE', 'A message of 1–4000 characters is required.');
    }
    return fixtureResponse({ message: `Mock AI response: ${request.body.message.trim()}`, model: 'mock-ai-director-v1', mockOnly: true, networkRequestPerformed: false, modelExecuted: false }, request.correlationId);
  });
}
