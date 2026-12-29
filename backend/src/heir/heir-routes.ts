import type { FastifyInstance } from 'fastify';
import { successResponse } from '../contracts/api.js';
import { requirePermission } from '../shared/auth.js';
import { PlatformError } from '../shared/errors.js';
import { heirController } from './heir-controller.js';

const HEIR_ACCESS = 'heir:access';

export function registerHeirRoutes(app: FastifyInstance, enableMockFixtures=false): void {
  const authorize=(request: Parameters<typeof requirePermission>[0])=>{requirePermission(request,HEIR_ACCESS);if(!enableMockFixtures)throw new PlatformError(503,"HEIR_DATA_UNAVAILABLE","Authoritative heir data is not connected.",true);};
  app.get('/api/v1/heir/dashboard', async (request) => {
    authorize(request);
    return successResponse(await heirController.getDashboard(), request.correlationId);
  });

  app.get('/api/v1/heir/health', async (request) => {
    authorize(request);
    return successResponse(await heirController.getHealth(), request.correlationId);
  });

  app.get('/api/v1/heir/revenue', async (request) => {
    authorize(request);
    return successResponse(await heirController.getRevenue(), request.correlationId);
  });

  app.get('/api/v1/heir/channels', async (request) => {
    authorize(request);
    return successResponse(await heirController.getChannels(), request.correlationId);
  });

  app.get('/api/v1/heir/ai-status', async (request) => {
    authorize(request);
    return successResponse(await heirController.getAiStatus(), request.correlationId);
  });

  app.get('/api/v1/heir/risks', async (request) => {
    authorize(request);
    return successResponse(await heirController.getRisks(), request.correlationId);
  });

  app.get('/api/v1/heir/training', async (request) => {
    authorize(request);
    return successResponse(await heirController.getTraining(), request.correlationId);
  });
}
