import type { FastifyInstance } from 'fastify';
import { successResponse } from '../contracts/api.js';
import { fixtureResponse } from '../shared/fixture-response.js';
import { GatewayController } from './gateway-controller.js';
import { GatewayService } from './gateway-service.js';
export function registerGatewayRoutes(app: FastifyInstance, enableMockFixtures = false): void {
  const controller = new GatewayController(new GatewayService(enableMockFixtures));
  app.get('/api/v1/gateway/status', async (request) => successResponse(controller.status(request), request.correlationId));
  app.get('/api/v1/gateway/endpoints', async (request) => fixtureResponse(controller.endpoints(request), request.correlationId));
  app.post<{ Params: { endpoint: string } }>('/api/v1/gateway/call/:endpoint', async (request) => fixtureResponse(controller.call(request), request.correlationId));
  app.get('/api/v1/gateway/logs', async (request) => fixtureResponse(controller.logs(request), request.correlationId));
  app.get('/api/v1/gateway/health', async (request) => fixtureResponse(controller.health(request), request.correlationId));
}
