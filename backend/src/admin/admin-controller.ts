import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../auth/permission.middleware.js';
import { PlatformError } from '../shared/errors.js';
import type { AdminService, AIConfiguration, ModerationStatus, UserStatus } from './admin-service.js';

function authorizeAdmin(request: FastifyRequest): void {
  requirePermission(request, 'admin:access');
}

export class AdminController {
  constructor(private readonly service: AdminService,private readonly mockOnly=false) {}
  private authorize(request:FastifyRequest){ authorizeAdmin(request); if(!this.mockOnly)throw new PlatformError(503,"ADMIN_DATA_UNAVAILABLE","Authoritative administration data is not connected.",true); }

  users(request: FastifyRequest) { this.authorize(request); return this.service.listUsers(); }
  updateUserStatus(request: FastifyRequest<{ Params: { id: string }; Body: { status: UserStatus } }>) {
    this.authorize(request);
    return this.service.updateUserStatus(request.params.id, request.body?.status);
  }
  channels(request: FastifyRequest) { this.authorize(request); return this.service.listChannels(); }
  moderateChannel(request: FastifyRequest<{ Params: { id: string }; Body: { status: ModerationStatus } }>) {
    this.authorize(request);
    return this.service.moderateChannel(request.params.id, request.body?.status);
  }
  aiConfig(request: FastifyRequest) { this.authorize(request); return this.service.getAIConfiguration(); }
  updateAIConfig(request: FastifyRequest<{ Body: AIConfiguration }>) {
    this.authorize(request);
    return this.service.updateAIConfiguration(request.body);
  }
  auditLogs(request: FastifyRequest) { this.authorize(request); return this.service.listAuditLogs(); }
  logs(request: FastifyRequest) { return this.auditLogs(request); }
  platforms(request: FastifyRequest) {
    this.authorize(request);
    return [
      { id: 'youtube-os', name: 'YouTube OS', status: 'ACTIVE', users: 184200 },
      { id: 'ai-arbitrage', name: 'AI Arbitrage', status: 'ACTIVE', users: 42100 },
      { id: 'market-pulse', name: 'AI Market Pulse Scalper', status: 'ACTIVE', users: 18700 },
      { id: 'video-creator', name: 'AI Video Creator Studio', status: 'ACTIVE', users: 63200 },
      { id: 'global-media', name: 'AIArbiTech TV Global Media', status: 'ACTIVE', users: 91500 },
    ];
  }
  health(request: FastifyRequest) { this.authorize(request); return this.service.getHealth(); }
}
