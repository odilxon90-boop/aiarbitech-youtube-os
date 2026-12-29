import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHealthRoutes } from '../src/health/routes.ts';
import { registerMonitoringHealthRoutes } from '../src/monitoring/healthcheck.ts';
import { registerMonitoringMiddleware } from '../src/monitoring/monitoring-middleware.ts';
import { MetricsCollector } from '../src/monitoring/metrics.ts';
import { getCacheWarmingConfig } from '../src/cache/warming.config.ts';

const register=(config,cache)=>{
 const routes=new Map();
 const app={get:(path,fn)=>routes.set(path,fn)};
 const metrics=new MetricsCollector();
 registerHealthRoutes(app,config);
 registerMonitoringHealthRoutes(app,metrics,cache,config.NODE_ENV==='test');
 return async path=>{
  const reply={statusCode:200,code(status){this.statusCode=status;return this;}};
  const body=await routes.get(path)({correlationId:'fixture-request'},reply);
  return {status:reply.statusCode,...body};
 };
};
const failCache={health:async()=>{throw new Error('secret-cache-fixture');}};

test('production readiness and dependency health fail closed while liveness remains independent',async()=>{
 let cacheCalls=0;
 const cache={health:async()=>{cacheCalls++;throw new Error('must not connect');}};
 for(const NODE_ENV of ['production','development']){
  const run=register({NODE_ENV,GLOBAL_ECOSYSTEM_BASE_URL:'https://configured.invalid'},cache);
  const ready=await run('/api/v1/health/ready');
  assert.equal(ready.status,503);
  assert.equal(ready.data.status,'NOT_READY');
  assert.equal(ready.data.productionReady,false);
  assert.equal(ready.data.checks.database,'NOT_VERIFIED');
  assert.equal(ready.data.checks.globalEcosystem,'NOT_VERIFIED');
  for(const path of ['/health/db','/health/gateway','/health/cache']){
   const result=await run(path);assert.equal(result.status,503);
   assert.equal(result.data.status,'NOT_VERIFIED');assert.equal(result.data.networkRequestPerformed,false);
  }
  assert.equal((await run('/api/v1/health/live')).data.status,'ALIVE');
  assert.equal((await run('/')).data.status,'ok');
 }
 assert.equal(cacheCalls,0);
});

test('foundation test readiness and synthetic dependency readings cannot claim production readiness',async()=>{
 const run=register({NODE_ENV:'test'},failCache);
 const ready=await run('/api/v1/health/ready');
 assert.equal(ready.status,200);assert.equal(ready.data.status,'READY');
 assert.equal(ready.data.mockOnly,true);
 assert.equal(ready.data.productionReady,false);
 assert.equal(ready.data.readinessScope,'FOUNDATION_TEST_ONLY');
 for(const path of ['/health/db','/health/gateway']){
  const result=await run(path);assert.equal(result.data.status,'NOT_VERIFIED');
  assert.equal(result.data.connectivity,'MOCK_CONNECTED');assert.equal(result.data.mockOnly,true);
 }
 const cache=await run('/health/cache');
 assert.equal(cache.status,503);assert.equal(cache.data.status,'UNAVAILABLE');
 assert.ok(!JSON.stringify(cache).includes('secret-cache-fixture'));
});

test('public cache health projects only approved fields and never returns raw dependency diagnostics',async()=>{
 const run=register({NODE_ENV:'test'},{health:async()=>({status:'UNAVAILABLE',warmedItems:2,failedItems:3,
  scheduledRefreshes:1,cacheHitRatePercent:5,lastError:'private uri fixture',password:'secret fixture'})});
 const cache=await run('/health/cache');
 assert.equal(cache.status,503);
 assert.deepEqual(cache.data,{status:'UNAVAILABLE',mockOnly:true,warmedItems:2,failedItems:3,scheduledRefreshes:1,cacheHitRatePercent:5});
});

test('actual monitoring hook logs route templates rather than raw URL, dynamic path or unmatched secrets',async()=>{
 let hook;
 const seen=[];
 const logger={info:(message,context)=>seen.push(context),warn:(message,context)=>seen.push(context),error:()=>{}};
 const metrics=new MetricsCollector();
 registerMonitoringMiddleware({addHook:(name,fn)=>{assert.equal(name,'onResponse');hook=fn;}},logger,metrics);
 for(const routeOptions of [{url:'/api/v1/users/:id'},{}]){
  await hook({method:'GET',correlationId:'fixture',routeOptions,url:'/api/v1/users/private-id?code=private-code'}, {statusCode:200,elapsedTime:600});
 }
 assert.ok(!JSON.stringify(seen).includes('private-code'));
 assert.ok(!JSON.stringify(seen).includes('private-id'));
 assert.deepEqual(seen.map(x=>x.path),['/api/v1/users/:id','/api/v1/users/:id','[unmatched]','[unmatched]']);
 assert.deepEqual(metrics.snapshot().endpoints.map(x=>x.endpoint),['/api/v1/users/:id','[unmatched]']);
});

test('synthetic warming configuration cannot be enabled outside explicit test runtime',()=>{
 const base={CACHE_WARMING_ENABLED:true,CACHE_WARMING_INTERVAL_SECONDS:900,CACHE_WARMING_MAX_ITEMS:50,CACHE_WARMING_RETRY_ATTEMPTS:3};
 assert.equal(getCacheWarmingConfig({...base,NODE_ENV:'production'}).enabled,false);
 assert.equal(getCacheWarmingConfig({...base,NODE_ENV:'development'}).enabled,false);
 assert.equal(getCacheWarmingConfig({...base,NODE_ENV:'test'}).enabled,true);
 assert.equal(getCacheWarmingConfig({...base,NODE_ENV:'test',CACHE_WARMING_ENABLED:false}).enabled,false);
});
