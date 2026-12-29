import test from 'node:test';
import assert from 'node:assert/strict';
import { GatewayService } from '../src/integration-gateway/gateway-service.ts';
import { registerGatewayRoutes } from '../src/integration-gateway/gateway-routes.ts';
const prefix='/api/v1/gateway/';
const status='GET '+prefix+'status';
const endpoints='GET '+prefix+'endpoints';
const logs='GET '+prefix+'logs';
const health='GET '+prefix+'health';
const call='POST '+prefix+'call/:endpoint';
const make=(enabled)=>{
 const routes=new Map();
 registerGatewayRoutes({get:(path,fn)=>routes.set('GET '+path,fn),post:(path,fn)=>routes.set('POST '+path,fn)},enabled);
 return routes;
};
const request=(owner='owner-a',endpoint='ai-core',permissions=['gateway:access'])=>({correlationId:'synthetic',auth:{sub:owner,permissions},params:{endpoint}});
const run=(routes,key,req=request())=>routes.get(key)(req);

test('all five actual handlers authenticate and authorize; non-test status is honest and four fixture operations deny', async()=>{
 const routes=make(false);
 assert.equal(routes.size,5);
 for (const fn of routes.values()) {
  await assert.rejects(()=>fn({...request(),auth:undefined}),{statusCode:401});
  await assert.rejects(()=>fn(request('owner-a','identity',[])),{statusCode:403});
 }
 const result=(await run(routes,status)).data;
 assert.equal(result.status,'DEGRADED');
 assert.equal(result.compatibility,'NOT_VERIFIED');
 assert.equal(result.mockOnly,false);
 assert.equal(result.externalRequestPerformed,false);
 assert.equal(result.retryPolicy,'DISABLED');
 for(const key of [endpoints,logs,health,call]) await assert.rejects(()=>run(routes,key),{statusCode:503,code:'GATEWAY_BINDING_NOT_VERIFIED'});
 const service=new GatewayService();
 assert.throws(()=>service.call('ai-core','owner-a'),{statusCode:503});
});

test('test-only operation is labelled, with unique IDs and no financial pseudo-success',async()=>{
 const routes=make(true);
 const first=await run(routes,call); const second=await run(routes,call);
 assert.notEqual(first.data.id,second.data.id);
 assert.equal(first.data.status,'SIMULATED');
 assert.equal(first.data.externalRequestPerformed,false);
 assert.equal(first.data.mockOnly,true);
 assert.equal(first.meta.mockOnly,true);
 assert.equal(first.meta.networkRequestPerformed,false);
 for(const endpoint of ['wallet','payment']) await assert.rejects(()=>run(routes,call,request('owner-a',endpoint)),{statusCode:503,code:'GATEWAY_FINANCIAL_BINDING_NOT_VERIFIED'});
 await assert.rejects(()=>run(routes,call,request('owner-a','invalid')),{statusCode:404,code:'GATEWAY_ENDPOINT_NOT_FOUND'});
 for(const key of [endpoints,logs,health]) assert.equal((await run(routes,key)).meta.mockOnly,true);
});

test('fixture logs are owner and app isolated, copied defensively, bounded at 50',async()=>{
 const routes=make(true), otherApp=make(true);
 const first=(await run(routes,call)).data;
 first.id='changed';
 const history=(await run(routes,logs)).data;
 assert.notEqual(history[0].id,'changed');
 const id=history[0].id;
 history[0].id='mutated';
 assert.equal((await run(routes,logs)).data[0].id,id);
 assert.ok(!(await run(routes,logs,request('owner-b'))).data.some(x=>x.id===id));
 assert.ok(!(await run(otherApp,logs)).data.some(x=>x.id===id));
 for(let i=0;i<55;i++) await run(routes,call);
 assert.equal((await run(routes,logs)).data.length,50);
});

test('fixture owner storage bounded without silently evicting existing logs',()=>{
 const service=new GatewayService(true);
 const first=service.call('identity','owner-0');
 for(let i=1;i<100;i++) service.call('identity','owner-'+i);
 assert.throws(()=>service.call('identity','new-owner'),{statusCode:429,code:'GATEWAY_FIXTURE_CAPACITY'});
 assert.equal(service.logs('owner-0')[0].id,first.id);
 const endpointList=service.endpoints(); endpointList[0].key='mutated';
 assert.equal(service.endpoints()[0].key,'identity');
});
