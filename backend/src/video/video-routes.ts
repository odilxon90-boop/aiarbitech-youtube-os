import type { FastifyInstance } from 'fastify';
import { successResponse } from '../contracts/api.js';
import { VideoController } from './video-controller.js';
import { VideoService } from './video-service.js';

export function registerVideoRoutes(
  app: FastifyInstance,
  seedFixtures = false,
): void {
  const controller=new VideoController(new VideoService(seedFixtures));
  app.get<{ Querystring: { genre?: string } }>('/api/v1/video/ideas', async (request) =>
    successResponse(controller.ideas(request), request.correlationId),
  );
  app.get<{ Querystring: { genre?: string } }>('/api/v1/videos/ideas', async (request) =>
    successResponse(
      request.query.genre ? controller.ideas(request).ideas.slice(0, 1) : controller.ideas(request).ideas,
      request.correlationId,
    ),
  );
  app.get<{ Params: { scriptId: string } }>('/api/v1/video/script/:scriptId', async (request) =>
    successResponse(controller.script(request), request.correlationId),
  );
  app.post<{ Body: { topic?: string; style?: string; length?: string } }>('/api/v1/video/generate', async (request) =>
    successResponse(controller.generate(request), request.correlationId),
  );
  app.get('/api/v1/video/projects', async (request) =>
    successResponse(controller.projects(request), request.correlationId),
  );
  app.get<{ Params: { projectId: string } }>('/api/v1/video/projects/:projectId', async (request) =>
    successResponse(controller.project(request), request.correlationId),
  );
}
