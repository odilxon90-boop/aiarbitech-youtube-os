import type { FastifyInstance } from 'fastify';

/**
 * API responses may contain identity-, permission-, or session-dependent data.
 * Do not allow browser or intermediary reuse across logout, principal changes
 * or permission revocation. Static frontend assets are outside this middleware.
 */
export function registerCacheMiddleware(app: FastifyInstance): void {
  app.addHook('onSend', async (request, reply, payload) => {
    const path = request.url.split('?')[0] ?? '';
    if (path === '/api' || path.startsWith('/api/')) {
      reply.header('Cache-Control', 'no-store');
    }
    return payload;
  });
}
