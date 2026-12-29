import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../auth/permission.middleware.js';
import { requireAuthenticated } from '../auth/auth.middleware.js';
import { PlatformError } from '../shared/errors.js';
import type { WorkflowService } from './workflow-service.js';

function authorizeWorkflow(request: FastifyRequest): string {
  requirePermission(request, 'workflow:access');
  return requireAuthenticated(request).sub;
}
export class WorkflowController {
  constructor(private readonly service: WorkflowService) {}
  start(request: FastifyRequest<{ Body: { userId?: string; title: string } }>) {
    const owner=authorizeWorkflow(request);
    const { userId, title } = request.body ?? {};
    if (typeof title !== 'string' || !title.trim() || title.length > 256 ||
      (userId !== undefined && (typeof userId !== 'string' || !userId.trim()))) {
      throw new PlatformError(400, 'INVALID_WORKFLOW_INPUT', 'A non-empty title up to 256 characters is required.');
    }
    if (userId !== undefined && userId !== owner) throw new PlatformError(403,'FORBIDDEN','Workflow ownership cannot be assigned to another user.');
    return this.service.start(owner, title.trim());
  }
  status(request: FastifyRequest<{ Params: { workflowId: string } }>) { return this.service.status(request.params.workflowId, authorizeWorkflow(request)); }
  history(request: FastifyRequest<{ Querystring: { userId?: string } }>) {
    const owner=authorizeWorkflow(request);
    if(request.query.userId !== undefined && request.query.userId !== owner) throw new PlatformError(403,'FORBIDDEN','History is limited to the workflow owner.');
    return this.service.historyForUser(owner);
  }
  pause(request: FastifyRequest<{ Params: { workflowId: string } }>) { return this.service.pause(request.params.workflowId, authorizeWorkflow(request)); }
  resume(request: FastifyRequest<{ Params: { workflowId: string } }>) { return this.service.resume(request.params.workflowId, authorizeWorkflow(request)); }
  cancel(request: FastifyRequest<{ Params: { workflowId: string } }>) { return this.service.cancel(request.params.workflowId, authorizeWorkflow(request)); }
}
