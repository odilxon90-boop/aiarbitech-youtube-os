import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../auth/permission.middleware.js';
import { PlatformError } from '../shared/errors.js';
import type { QualityService } from './quality-service.js';

interface VideoParams {
  videoId: string;
}

function authorizeQualityRead(request: FastifyRequest): void {
  requirePermission(request, 'quality:read');
}

export class QualityController {
  constructor(private readonly qualityService: QualityService,private readonly mockOnly=false) {}
  private assertAvailable(){if(!this.mockOnly)throw new PlatformError(503,'QUALITY_EVIDENCE_UNAVAILABLE','Verified video quality and rights evidence is not connected.',true);}

  score(request: FastifyRequest<{ Params: VideoParams }>) {
    authorizeQualityRead(request);
    this.assertAvailable();
    return this.qualityService.getScore(request.params.videoId);
  }

  retention(request: FastifyRequest<{ Params: VideoParams }>) {
    authorizeQualityRead(request);
    this.assertAvailable();
    return this.qualityService.getRetention(request.params.videoId);
  }

  readiness(request: FastifyRequest<{ Params: VideoParams }>) {
    authorizeQualityRead(request);
    this.assertAvailable();
    return this.qualityService.getReadiness(request.params.videoId);
  }

  checklist(request: FastifyRequest<{ Params: VideoParams }>) {
    authorizeQualityRead(request);
    this.assertAvailable();
    return this.qualityService.getChecklist(request.params.videoId);
  }
}
