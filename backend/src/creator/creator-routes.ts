import type { FastifyInstance } from 'fastify';
import { fixtureResponse } from '../shared/fixture-response.js';
import { requirePermission } from '../auth/permission.middleware.js';
import { dashboardController } from '../dashboard/dashboard-controller.js';
import { getAnalyticsPerformance } from '../analytics/analytics-service.js';
import { PlatformError } from '../shared/platform-error.js';

interface VideoPlanRequest {
  prompt: string;
}

export function registerCreatorRoutes(app: FastifyInstance, enableMockFixtures = false): void {
  const requireFixture = () => {
    if (!enableMockFixtures) throw new PlatformError(503, 'CREATOR_DATA_NOT_VERIFIED',
      'Verified creator data and production execution are not connected.');
  };
  app.get('/api/v1/creator/stats', async (request) => {
    requirePermission(request, 'dashboard:access');
    requireFixture();
    return fixtureResponse(await dashboardController.getSummary(), request.correlationId);
  });
  app.get('/api/v1/creator/revenue', async (request) => {
    requirePermission(request, 'dashboard:access');
    requireFixture();
    const summary = await dashboardController.getSummary();
    return fixtureResponse(summary.revenueSeries, request.correlationId);
  });
  app.get('/api/v1/creator/videos', async (request) => {
    requirePermission(request, 'videos:read');
    requireFixture();
    const performance = await getAnalyticsPerformance();
    return fixtureResponse({ count: performance.topVideos.length, videos: performance.topVideos }, request.correlationId);
  });
  app.post<{ Body: VideoPlanRequest }>('/api/v1/creator/plan', async (request) => {
    requirePermission(request, 'ai:access');
    requireFixture();
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    if (!prompt || prompt.length > 4000) {
      throw new PlatformError(400, 'INVALID_REQUEST', 'A video prompt of 1–4000 characters is required.');
    }
    return fixtureResponse({
      prompt,
      status: 'TEMPLATE_PREVIEW',
      mockOnly: true, networkRequestPerformed: false, jobDispatched: false,
      plan: {
        hook: `Open with the strongest insight from: ${prompt}`,
        scenes: ['Hook and context', 'Core explanation', 'Practical next steps', 'Call to action'],
        nextAction: 'Review the outline before generating assets.',
      },
      createdAt: new Date().toISOString(),
    }, request.correlationId);
  });
}
