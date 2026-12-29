import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, NoopLogger } from '../app/server.js';
import { loadEnvironment } from '../config/environment.js';
import { JwtService } from '../auth/jwt.service.js';
const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
afterEach(async () => Promise.all(apps.splice(0).map(app => app.close())));

describe('Unverified creator metrics fail closed', () => {
  it('returns no fabricated revenue, scores or channel statistics outside the explicit test fixture', async () => {
    const config=loadEnvironment({NODE_ENV:'production',DATABASE_URL:'postgresql://localhost:5432/youtube_os',JWT_SECRET:'synthetic-creator-metrics-fixture-secret-only',AUTH_BOOTSTRAP_ADMIN_PASSWORD:'synthetic-admin-password-only'});
    const app=await buildApp({config,logger:new NoopLogger()});apps.push(app);
    const token=new JwtService(config.JWT_SECRET!,config.JWT_EXPIRES_IN,config.JWT_REFRESH_EXPIRES_IN).sign({id:'synthetic-creator',email:'creator@example.test',role:'Creator',permissions:['dashboard:read','analytics:read']});
    for(const url of ['/api/v1/dashboard/summary','/api/v1/dashboard/kpi','/api/v1/dashboard/recommendations','/api/v1/analytics/summary','/api/v1/analytics/trends','/api/v1/analytics/performance','/api/v1/analytics/overview']){
      const denied=await app.inject({method:'GET',url});expect(denied.statusCode).toBe(401);
      const allowed=await app.inject({method:'GET',url,headers:{authorization:'Bearer '+token}});expect(allowed.statusCode).toBe(503);expect(allowed.json().data).toBeUndefined();expect(allowed.headers['cache-control']).toBe('no-store');
    }
  });
  it('does not substitute another channel or date range when mock analytics are not found', async () => {
    const app=await buildApp({config:loadEnvironment({NODE_ENV:'test',DATABASE_URL:'postgresql://localhost:5432/youtube_os'}),logger:new NoopLogger()});apps.push(app);
    const headers={authorization:'Bearer mock-creator-token'};
    expect((await app.inject({url:'/api/v1/analytics/overview?channel=unknown&range=week',headers})).statusCode).toBe(404);
    expect((await app.inject({url:'/api/v1/analytics/overview?channel=channel-2&range=month',headers})).statusCode).toBe(404);
    expect((await app.inject({url:'/api/v1/analytics/overview?channel=channel-1&range=invalid',headers})).statusCode).toBe(400);
    expect((await app.inject({url:'/api/v1/analytics/overview?channel=channel-1&range=week',headers})).statusCode).toBe(200);
  });
});
