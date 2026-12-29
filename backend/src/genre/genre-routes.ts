import type { FastifyInstance } from 'fastify';
import { successResponse } from '../contracts/api.js';
import { GenreController } from './genre-controller.js';
import { GenreService } from './genre-service.js';

export function registerGenreRoutes(
  app: FastifyInstance,
  enableMockFixtures = false,
  controller = new GenreController(new GenreService(),enableMockFixtures),
): void {
  app.get('/api/v1/genre/trends', async (request) =>
    successResponse(controller.trends(request), request.correlationId),
  );
  app.get<{ Querystring: { channelId?: string } }>('/api/v1/genre/recommendations', async (request) =>
    successResponse(controller.recommendations(request), request.correlationId),
  );
  app.get<{ Querystring: { channelId?: string } }>('/api/v1/genres/recommendations', async (request) =>
    successResponse(controller.recommendations(request), request.correlationId),
  );
  app.get('/api/v1/genre/popularity', async (request) =>
    successResponse(controller.popularity(request), request.correlationId),
  );
  app.get<{ Params: { genreId: string } }>('/api/v1/genre/:genreId/details', async (request) =>
    successResponse(controller.details(request), request.correlationId),
  );
}
