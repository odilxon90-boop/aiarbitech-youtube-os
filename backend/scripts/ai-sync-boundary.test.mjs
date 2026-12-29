import test from 'node:test';
import assert from 'node:assert/strict';
import { AISyncService } from '../src/ai-sync/ai-sync-service.ts';
import { registerAISyncRoutes } from '../src/ai-sync/ai-sync-routes.ts';

const registered=(enableMockFixtures)=>{
 const routes=new Map();
 registerAISyncRoutes({get:(path,handler)=>routes.set('GET '+path,handler),post:(path,handler)=>routes.set('POST '+path,handler)},enableMockFixtures);
 return routes;
};
const request=(permissions=['ai-sync:access'])=>({correlationId:'synthetic-request',auth:{sub:'synthetic-creator',permissions},params:{conflictId:'conflict-01'},body:{resolution:'ACCEPT_GLOBAL'}});
const run=(routes,key,req=request())=>routes.get(key)(req);
test('all six actual route handlers enforce auth then refuse unverified real sync',async()=>{
 const routes=registered(false); assert.equal(routes.size,6);
 for(const [key,handler] of routes){
  await assert.rejects(()=>handler({...request(),auth:undefined}),{statusCode:401});
  await assert.rejects(()=>handler(request([])),{statusCode:403});
  await assert.rejects(()=>handler(request()),{statusCode:503,code:'AI_SYNC_NOT_VERIFIED'});
 }
});
test('test-only handlers isolate mutable state between app registrations, validate conflict input, and label receipts',async()=>{
 const a=registered(true),b=registered(true);
 const sync=async()=> (await run(a,'POST /api/v1/ai-sync/force-sync')).data;
 const first=await sync(),second=await sync();
 assert.equal(first.mockOnly,true);assert.equal(first.networkRequestPerformed,false);assert.notEqual(first.id,second.id);
 assert.equal((await run(a,'GET /api/v1/ai-sync/history')).data.length,22);
 assert.equal((await run(b,'GET /api/v1/ai-sync/history')).data.length,20);
 assert.equal((await run(a,'GET /api/v1/ai-sync/status')).data.mockOnly,true);
 const key='POST /api/v1/ai-sync/resolve/:conflictId';
 await assert.rejects(()=>run(a,key,{...request(),body:{resolution:'INVALID'}}),{statusCode:400});
 assert.equal((await run(a,key)).data.resolution,'ACCEPT_GLOBAL');
 assert.equal((await run(b,'GET /api/v1/ai-sync/conflicts')).data[0].resolution,'UNRESOLVED');
 await assert.rejects(()=>run(a,key,{...request(),params:{conflictId:'missing'}}),{statusCode:404});
});
test('bounded fixture history and copied objects cannot mutate stored state',()=>{
 const service=new AISyncService();
 for(let i=0;i<110;i++)service.forceSync();
 assert.equal(service.getHistory().length,100);
 const conflict=service.getConflicts();conflict[0].resolution='ACCEPT_GLOBAL';
 assert.equal(service.getConflicts()[0].resolution,'UNRESOLVED');
});
