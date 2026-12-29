import type { FastifyRequest } from 'fastify';
import { PlatformError } from '../shared/platform-error.js';
import { requireAISyncAccess } from './ai-sync-middleware.js';
import type { AISyncService, ConflictResolution } from './ai-sync-service.js';

export class AISyncController {
  constructor(private readonly service: AISyncService, private readonly mockOnly=false) {}
  private authorize(request: FastifyRequest){requireAISyncAccess(request);if(!this.mockOnly)throw new PlatformError(503,"AI_SYNC_NOT_VERIFIED","Global AI Core synchronization is not verified or enabled.",true);}
  status(request: FastifyRequest) { this.authorize(request); return this.service.getStatus(); }
  history(request: FastifyRequest) { this.authorize(request); return this.service.getHistory(); }
  forceSync(request: FastifyRequest) { this.authorize(request); return this.service.forceSync(); }
  conflicts(request: FastifyRequest) { this.authorize(request); return this.service.getConflicts(); }
  resolve(request: FastifyRequest<{ Params: { conflictId: string }; Body: { resolution: Exclude<ConflictResolution, 'UNRESOLVED'> } }>) {
    this.authorize(request);
    return this.service.resolveConflict(request.params.conflictId, request.body?.resolution);
  }
  models(request: FastifyRequest) { this.authorize(request); return this.service.getModels(); }
}
