import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { successResponse } from '../contracts/api.js';
import { requirePermission } from '../shared/auth.js';
import { PlatformError } from '../shared/errors.js';
import { createMemoryController } from './memory-controller.js';

const MEMORY_READ = 'memory:read';
const MEMORY_WRITE = 'memory:write';
const boundedText = z.string().trim().min(1).max(1024);
const id = z.string().trim().min(1).max(128);
const preferencesSchema = z.object({
  stylePreferences: z.array(z.object({ id, category: boundedText, value: boundedText, confidence: z.number().min(0).max(1) }).strict()).max(100),
  contentPreferences: z.array(z.object({ id, topic: boundedText, format: boundedText, priority: z.enum(['HIGH','MEDIUM','LOW']), note: z.string().max(1024) }).strict()).max(100),
}).strict();
const learningSchema = z.object({event: boundedText,result: boundedText}).strict();

export function registerMemoryRoutes(app: FastifyInstance, seedFixtures = false): void {
  const controller = createMemoryController(seedFixtures);
  app.get('/api/v1/memory/summary', async (request) => {
    const principal = requirePermission(request, MEMORY_READ);
    return successResponse(await controller.getSummary(principal.subject), request.correlationId);
  });
  app.get('/api/v1/memory/preferences', async (request) => {
    const principal = requirePermission(request, MEMORY_READ);
    return successResponse(await controller.getPreferences(principal.subject), request.correlationId);
  });
  app.put('/api/v1/memory/preferences', async (request) => {
    const principal = requirePermission(request, MEMORY_WRITE);
    const input = preferencesSchema.safeParse(request.body);
    if (!input.success) throw new PlatformError(400, 'VALIDATION_ERROR', 'Invalid memory preferences.');
    return successResponse(await controller.updatePreferences(principal.subject, input.data), request.correlationId);
  });
  app.get('/api/v1/memory/decisions', async (request) => {
    const principal = requirePermission(request, MEMORY_READ);
    return successResponse(await controller.getDecisions(principal.subject), request.correlationId);
  });
  app.post('/api/v1/memory/learn', async (request) => {
    const principal = requirePermission(request, MEMORY_WRITE);
    const input = learningSchema.safeParse(request.body);
    if (!input.success) throw new PlatformError(400, 'VALIDATION_ERROR', 'Invalid learning entry.');
    return successResponse(await controller.addLearning(principal.subject, input.data), request.correlationId);
  });
}
