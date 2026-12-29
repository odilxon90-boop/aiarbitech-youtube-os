import type { FastifyInstance } from 'fastify';
import { requirePermission as requireJwtPermission } from '../auth/permission.middleware.js';
import { successResponse } from '../contracts/api.js';
import { requirePermission } from '../shared/auth.js';
import { PlatformError } from '../shared/errors.js';
import { dashboardController } from './dashboard-controller.js';

const DASHBOARD_READ = 'dashboard:read';

/**
 * Creator Dashboard routes. GET only, authenticated, and permission-checked.
 * Returns structured JSON via the shared API envelope.
 */
export function registerDashboardRoutes(app: FastifyInstance, enableMockFixtures = false): void {
  const assertAvailable = () => { if (!enableMockFixtures) throw new PlatformError(503, 'DASHBOARD_DATA_UNAVAILABLE', 'Verified creator dashboard data is not connected.', true); };
  app.get('/api/v1/dashboard/summary', async (request) => {
    if (request.auth && 'sub' in request.auth && request.auth.permissions.includes('dashboard:access')) {
      requireJwtPermission(request, 'dashboard:access');
      assertAvailable();
      return successResponse(
        { creatorScore: 72, activeWorkflows: 2, qualityScore: 91, viewsTrendPercent: 12 },
        request.correlationId,
      );
    }
    requirePermission(request, DASHBOARD_READ);
    assertAvailable();
    return successResponse(await dashboardController.getSummary(), request.correlationId);
  });

  app.get('/api/v1/dashboard/kpi', async (request) => {
    requirePermission(request, DASHBOARD_READ);
    assertAvailable();
    return successResponse(await dashboardController.getKpis(), request.correlationId);
  });

  app.get('/api/v1/dashboard/recommendations', async (request) => {
    requirePermission(request, DASHBOARD_READ);
    assertAvailable();
    return successResponse(await dashboardController.getRecommendations(), request.correlationId);
  });
}