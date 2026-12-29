/**
 * Compatibility adapter. The old onRequest response cache ran before
 * authentication and route-level permission checks. Do not reactivate it.
 * The actively mounted middleware only adds a no-store response policy.
 * Explicit service caches must be reviewed independently for ownership,
 * permissions, freshness and invalidation before being used by a handler.
 */
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { registerCacheMiddleware as registerNoStorePolicy } from '../middleware/cache.middleware.js';

interface CacheConfig {
  key: (request: FastifyRequest) => string;
  ttl: number;
}

export function registerCacheMiddleware(app: FastifyInstance): void {
  registerNoStorePolicy(app);
}

/** @deprecated Automatic API response caching is intentionally disabled. */
export function registerCustomCacheConfig(_pattern: string, _config: CacheConfig): void {
  throw new Error('Automatic API response caching is disabled; use a reviewed service-level cache.');
}

export function getCacheConfigs(): Record<string, CacheConfig> {
  return {};
}
