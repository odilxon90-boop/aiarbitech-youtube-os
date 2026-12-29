import test from 'node:test';
import assert from 'node:assert/strict';
import { registerCreatorRoutes } from '../src/creator/creator-routes.ts';
import { registerJourneyRoutes } from '../src/journey/routes.ts';
const HEALTH = 'GET /api/v1/journey/health';
const ANALYTICS = 'GET /api/v1/journey/analytics/overview';
const PLAN = 'POST /api/v1/creator/plan';
const CHAT = 'POST /api/v1/journey/ai/chat/send';
const required = new Map([
 ['GET /api/v1/creator/stats','dashboard:access'],
 ['GET /api/v1/creator/revenue','dashboard:access'],
 ['GET /api/v1/creator/videos','videos:read'],
 [PLAN,'ai:access'],
 ['GET /api/v1/journey/dashboard/summary','dashboard:access'],
 [ANALYTICS,'analytics:access'],
 [CHAT,'ai:access'],
]);
const fixture = (enabled) => {
  const routes = new Map();
  const app = {get:(path,handler)=>routes.set('GET '+path,handler),post:(path,handler)=>routes.set('POST '+path,handler)};
  registerCreatorRoutes(app, enabled);
  registerJourneyRoutes(app, enabled);
  return routes;
};
const request = (permissions=[],extra={}) => ({correlationId:'fixture-request',auth:{sub:'synthetic-owner',permissions},
 query:{}, body:{prompt:'Outline',message:'Hello'},...extra});
const run=(routes,key,extra={})=>routes.get(key)(request([required.get(key)],extra));

test('seven actual legacy business routes deny unauthenticated, unauthorized and non-test access; public liveness is unchanged',async()=>{
 const routes=fixture(false);
 assert.equal(routes.size,8);
 for (const [key,permission] of required) {
   const handler=routes.get(key);
   await assert.rejects(()=>handler(request([permission],{auth:undefined})), {statusCode:401});
   await assert.rejects(()=>handler(request([])),{statusCode:403});
   await assert.rejects(()=>handler(request([permission])), {statusCode:503,
     code:key.includes('/creator/')?'CREATOR_DATA_NOT_VERIFIED':'JOURNEY_DATA_NOT_VERIFIED'});
 }
 assert.equal((await routes.get(HEALTH)(request([],{auth:undefined}))).data.status,'ALIVE');
});

test('authorized test-only fixtures keep legacy data shapes and explicit metadata',async()=>{
 const routes=fixture(true);
 for (const key of required.keys()) {
   const result=await run(routes,key);
   assert.equal(result.meta.mockOnly,true);
   assert.equal(result.meta.networkRequestPerformed,false);
   assert.equal(result.meta.correlationId,'fixture-request');
   assert.ok(result.data);
 }
 const videos=(await run(routes,'GET /api/v1/creator/videos')).data;
 assert.equal(videos.count,videos.videos.length);
 const plan=(await run(routes,PLAN)).data;
 assert.equal(plan.status,'TEMPLATE_PREVIEW');
 assert.equal(plan.jobDispatched,false);
 const chat=(await run(routes,CHAT)).data;
 assert.equal(chat.mockOnly,true);
 assert.equal(chat.modelExecuted,false);
});

test('legacy planning/chat reject malformed and oversized inputs; valid result is no job or model execution',async()=>{
 const routes=fixture(true);
 for (const bad of [null,{},1,[],{prompt:4,message:4},{prompt:' ',message:' '},
   {prompt:'x'.repeat(4001),message:'x'.repeat(4001)}]) {
    await assert.rejects(()=>run(routes,PLAN,{body:bad}),{statusCode:400});
    await assert.rejects(()=>run(routes,CHAT,{body:bad}),{statusCode:400});
 }
 assert.equal((await run(routes,PLAN,{body:{prompt:'  Outline  '}})).data.prompt,'Outline');
 assert.equal((await run(routes,CHAT,{body:{message:'  Hello  '}})).data.message,'Mock AI response: Hello');
});

test('journey filters reject invalid types/conflicts, unknown channels, and return independent snapshot copies',async()=>{
 const routes=fixture(true);
 for(const query of [{range:'year'},{range:5},{dateRange:'week',range:'month'},{channel:[]},{channel:''}]) {
   await assert.rejects(()=>run(routes,ANALYTICS,{query}),{statusCode:400});
 }
 await assert.rejects(()=>run(routes,ANALYTICS,{query:{channel:'other'}}),{statusCode:404});
 await assert.rejects(()=>run(routes,ANALYTICS,{query:{channel:'channel-2',range:'month'}}),{statusCode:404});
 const query={channel:'channel-2',dateRange:'week'};
 const first=(await run(routes,ANALYTICS,{query})).data;
 assert.equal(first.channel,'channel-2'); first.views[0]=9999;
 assert.equal((await run(routes,ANALYTICS,{query})).data.views[0],85);
 assert.equal((await run(fixture(true),ANALYTICS,{query})).data.views[0],85);
});
