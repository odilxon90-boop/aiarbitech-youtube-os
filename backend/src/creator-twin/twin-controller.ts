import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../auth/permission.middleware.js';
import { requireAuthenticated } from '../auth/auth.middleware.js';
import type { TwinService } from './twin-service.js';
function owner(request: FastifyRequest): string { requirePermission(request, 'twin:access'); return requireAuthenticated(request).sub; }
export class TwinController {
  constructor(private readonly service: TwinService) {}
  status(request: FastifyRequest) { return this.service.statusInfo(owner(request)); }
  activate(request: FastifyRequest) { return this.service.activate(owner(request)); }
  deactivate(request: FastifyRequest) { return this.service.deactivate(owner(request)); }
  decisions(request: FastifyRequest) { return this.service.decisions(owner(request)); }
  learn(request: FastifyRequest<{ Body: { source: string; summary: string } }>) { return this.service.learn(owner(request),request.body?.source,request.body?.summary); }
  recommendations(request: FastifyRequest) { return this.service.recommendations(owner(request)); }
}
