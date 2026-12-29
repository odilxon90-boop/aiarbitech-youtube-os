import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../auth/permission.middleware.js';
import { PlatformError } from '../shared/errors.js';
import type { MusicService } from './music-service.js';

export class MusicController {
  constructor(private readonly service: MusicService,private readonly mockOnly=false) {}
  private assertAvailable(){if(!this.mockOnly)throw new PlatformError(503,'MUSIC_RIGHTS_UNAVAILABLE','No verified music library or license provider is connected.',true);}

  browse(request: FastifyRequest<{ Querystring: { genre?: string } }>) {
    requirePermission(request, 'music:read');
    this.assertAvailable();
    if (request.query.genre !== undefined && (typeof request.query.genre !== 'string'||request.query.genre.trim() === ''||request.query.genre.length>160)) {
      throw new PlatformError(400, 'INVALID_MUSIC_QUERY', 'genre must not be blank.');
    }
    return this.service.browse(request.query.genre);
  }

  search(request: FastifyRequest<{ Querystring: { q?: string } }>) {
    requirePermission(request, 'music:read');
    this.assertAvailable();
    if (typeof request.query.q !== 'string' || request.query.q.trim() === ''||request.query.q.length>160) {
      throw new PlatformError(400, 'INVALID_MUSIC_QUERY', 'q is required.');
    }
    return this.service.search(request.query.q);
  }

  license(request: FastifyRequest<{ Params: { trackId: string }; Body: { commercialUse?: boolean } }>) {
    requirePermission(request, 'music:license');
    this.assertAvailable();
    if (request.body?.commercialUse !== undefined && typeof request.body.commercialUse !== 'boolean') {
      throw new PlatformError(400, 'INVALID_MUSIC_LICENSE_INPUT', 'commercialUse must be a boolean.');
    }
    return {...this.service.authorizeUse(request.params.trackId, request.body?.commercialUse ?? true),mockOnly:true,realLicenseGranted:false};
  }
}
