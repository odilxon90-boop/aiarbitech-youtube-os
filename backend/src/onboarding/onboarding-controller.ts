import type { FastifyRequest } from 'fastify';
import { requirePermission } from '../auth/permission.middleware.js';
import { requireAuthenticated } from '../auth/auth.middleware.js';
import { PlatformError } from '../shared/errors.js';
import type { OnboardingService } from './onboarding-service.js';
function owner(request: FastifyRequest, supplied?: unknown): string {
  requirePermission(request, 'onboarding:access');
  const id = requireAuthenticated(request).sub;
  if (supplied !== undefined && typeof supplied !== 'string') throw new PlatformError(400,'INVALID_OWNER','Invalid owner identifier.');
  if (supplied !== undefined && supplied !== id) throw new PlatformError(403,'OWNER_MISMATCH','Only the authenticated creator may access this onboarding state.');
  return id;
}
export class OnboardingController {
  constructor(private readonly service: OnboardingService) {}
  steps(request: FastifyRequest) { owner(request); return this.service.steps(); }
  submitStep(request: FastifyRequest<{ Params: { stepId: string }; Body: { userId: string; data: Record<string, unknown> } }>) {
    const id = owner(request, request.body?.userId);
    return this.service.submitStep(id,request.params.stepId,request.body?.data);
  }
  status(request: FastifyRequest<{ Querystring: { userId: string } }>) { return this.service.status(owner(request,request.query?.userId)); }
  complete(request: FastifyRequest<{ Body: { userId: string } }>) { return this.service.complete(owner(request,request.body?.userId)); }
}
