import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../shared/auth.js';
import { PlatformError } from '../shared/errors.js';
import type { GenreService } from './genre-service.js';

export class GenreController {
  constructor(private readonly service: GenreService,private readonly mockOnly=false) {}
  private assertAvailable(){if(!this.mockOnly)throw new PlatformError(503,'GENRE_DATA_UNAVAILABLE','Verified creator genre data is not connected.',true);}

  trends(request: FastifyRequest) {
    requirePermission(request, 'genre:read');
    this.assertAvailable();
    return this.service.getTrends();
  }

  recommendations(request: FastifyRequest<{ Querystring: { channelId?: string } }>) {
    const principal=requirePermission(request, 'genre:read');
    this.assertAvailable();
    if(request.query.channelId!==undefined&&(typeof request.query.channelId!=='string'||!request.query.channelId.trim()||request.query.channelId.length>128))throw new PlatformError(400,'INVALID_GENRE_CHANNEL','A bounded channel ID is required.');
    if (typeof request.query.channelId === 'string' && request.query.channelId.trim() !== '') {
      return this.service.getLegacyRecommendations(principal.subject,request.query.channelId.trim());
    }
    return this.service.getRecommendations();
  }

  popularity(request: FastifyRequest) {
    requirePermission(request, 'genre:read');
    this.assertAvailable();
    return this.service.getPopularity();
  }

  details(request: FastifyRequest<{ Params: { genreId: string } }>) {
    requirePermission(request, 'genre:read');
    this.assertAvailable();
    const genre = this.service.getDetails(request.params.genreId);
    if (!genre) {
      throw new PlatformError(404, 'NOT_FOUND', `Genre ${request.params.genreId} was not found.`);
    }
    return { genre };
  }
}
