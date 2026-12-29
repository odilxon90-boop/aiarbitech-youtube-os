import { randomUUID } from 'node:crypto';
import { PlatformError } from '../shared/platform-error.js';
export type GatewayStatus = 'ACTIVE' | 'DEGRADED' | 'DOWN';
export interface GatewayEndpoint { key: string; name: string; capability: 'Identity' | 'Security' | 'AI Core' | 'Wallet' | 'Payment'; rateLimitPerMinute: number; }
export interface GatewayLog { id: string; timestamp: string; endpoint: string; status: 'SIMULATED' | 'THROTTLED' | 'FALLBACK'; mockOnly: true; externalRequestPerformed: false; latencyMs: number; retryCount: number; circuitState: 'CLOSED' | 'OPEN'; }
export interface GatewayHealth { metric: string; value: string; status: 'HEALTHY' | 'WARNING'; }
const endpoints: readonly GatewayEndpoint[] = [
  { key: 'identity', name: 'Identity service', capability: 'Identity', rateLimitPerMinute: 60 },
  { key: 'security', name: 'Security service', capability: 'Security', rateLimitPerMinute: 120 },
  { key: 'ai-core', name: 'AI Core service', capability: 'AI Core', rateLimitPerMinute: 30 },
  { key: 'wallet', name: 'Wallet service', capability: 'Wallet', rateLimitPerMinute: 60 },
  { key: 'payment', name: 'Payment service', capability: 'Payment', rateLimitPerMinute: 40 },
];
const seedLogs: readonly GatewayLog[] = Array.from({ length: 50 }, (_, index) => ({ id: `gateway-log-${String(index + 1).padStart(2, '0')}`, timestamp: `2026-08-09T${String(18 - Math.floor(index / 4)).padStart(2, '0')}:${String((index * 3) % 60).padStart(2, '0')}:00.000Z`, endpoint: endpoints[index % endpoints.length]!.key, status: index % 17 === 0 ? 'THROTTLED' : index % 11 === 0 ? 'FALLBACK' : 'SIMULATED', mockOnly: true, externalRequestPerformed: false, latencyMs: 45 + (index % 7) * 15, retryCount: index % 11 === 0 ? 1 : 0, circuitState: 'CLOSED' }));
const health: readonly GatewayHealth[] = [
  { metric: 'Availability', value: '99.9%', status: 'HEALTHY' },
  { metric: 'Mock latency', value: '74ms', status: 'HEALTHY' },
  { metric: 'Mock error rate', value: '0.2%', status: 'HEALTHY' },
  { metric: 'Rate-limit utilization', value: '42%', status: 'HEALTHY' },
  { metric: 'Circuit breaker', value: 'CLOSED', status: 'HEALTHY' },
];
const MAX_OWNERS = 100;
const MAX_LOGS = 50;
export class GatewayService {
  private readonly ownerLogs = new Map<string, GatewayLog[]>();

  constructor(private readonly enableMockFixtures = false) {}

  private requireFixture(): void {
    if (!this.enableMockFixtures) {
      throw new PlatformError(503, 'GATEWAY_BINDING_NOT_VERIFIED', 'Verified gateway binding is unavailable; no external request was performed.');
    }
  }

  status() {
    return {
      status: 'DEGRADED' as GatewayStatus, compatibility: 'NOT_VERIFIED',
      externalRequestPerformed: false, mockOnly: this.enableMockFixtures,
      retryPolicy: 'DISABLED', circuitBreaker: 'OPEN',
    };
  }

  endpoints(): readonly GatewayEndpoint[] {
    this.requireFixture();
    return structuredClone(endpoints);
  }

  call(endpoint: string, owner: string): GatewayLog {
    this.requireFixture();
    if (typeof endpoint !== 'string' || !endpoints.some(item => item.key === endpoint)) {
      throw new PlatformError(404, 'GATEWAY_ENDPOINT_NOT_FOUND', 'Gateway endpoint not found.');
    }
    // Financial and wallet actions remain blocked, even in a fixture.
    if (endpoint === 'wallet' || endpoint === 'payment') {
      throw new PlatformError(503, 'GATEWAY_FINANCIAL_BINDING_NOT_VERIFIED', 'Financial gateway execution is disabled.');
    }
    let entries = this.ownerLogs.get(owner);
    if (!entries) {
      if (this.ownerLogs.size >= MAX_OWNERS) throw new PlatformError(429, 'GATEWAY_FIXTURE_CAPACITY', 'Disposable gateway fixture capacity reached.');
      entries = structuredClone([...seedLogs]);
      this.ownerLogs.set(owner, entries);
    }
    const entry: GatewayLog = {
      id: randomUUID(), timestamp: new Date().toISOString(), endpoint,
      status: 'SIMULATED', mockOnly: true, externalRequestPerformed: false,
      latencyMs: 0, retryCount: 0, circuitState: 'OPEN',
    };
    entries.unshift(entry);
    entries.length = Math.min(entries.length, MAX_LOGS);
    return structuredClone(entry);
  }

  logs(owner: string): readonly GatewayLog[] {
    this.requireFixture();
    return structuredClone(this.ownerLogs.get(owner) ?? [...seedLogs]);
  }

  health(): readonly GatewayHealth[] {
    this.requireFixture();
    return structuredClone(health);
  }
}
