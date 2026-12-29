import { afterEach,describe,expect,it } from 'vitest';
import { buildApp, NoopLogger } from '../app/server.js';
import { loadEnvironment } from '../config/environment.js';
import { JwtService } from '../auth/jwt.service.js';
const secret='synthetic-executive-fixture-only-secret';
const apps: Awaited<ReturnType<typeof buildApp>>[]=[];
async function makeApp(mode:'production'|'test'='test'){
 const app=await buildApp({config:loadEnvironment({NODE_ENV:mode,DATABASE_URL:'postgresql://localhost:5432/youtube_os',JWT_SECRET:secret,AUTH_BOOTSTRAP_ADMIN_PASSWORD:'synthetic-admin-password'}),logger:new NoopLogger()});apps.push(app);return app;
}
const headers=(id:string,permissions:string[])=>({authorization:'Bearer '+new JwtService(secret,'7d','30d').sign({id,email:id+'@example.test',role:'Admin',permissions})});
afterEach(async()=>Promise.all(apps.splice(0).map(a=>a.close())));
describe('Executive panels fixture scope',()=>{
 it('blocks fabricated executive data and administrative mutations outside testing',async()=>{
  const a=await makeApp('production');
  for(const [url,permission] of [['/api/v1/president/revenue','president:access'],['/api/v1/heir/dashboard','heir:access'],['/api/v1/admin/users','admin:access']]){
   expect((await a.inject({url})).statusCode).toBe(401);
   expect((await a.inject({url,headers:headers('unauthorized',[])})).statusCode).toBe(403);
   const r=await a.inject({url,headers:headers('fixture', [permission!])});expect(r.statusCode).toBe(503);expect(r.json().data).toBeUndefined();
  }
  const r=await a.inject({method:'PUT',url:'/api/v1/admin/users/user-01/status',headers:headers('fixture',['admin:access']),payload:{status:'SUSPENDED'}});expect(r.statusCode).toBe(503);
 },30000);
 it('keeps permissions separate, fixture mutations scoped to app, and validates unsafe input',async()=>{
  const a=await makeApp(),b=await makeApp(),admin=headers('admin-fixture',['admin:access']),heir=headers('heir-fixture',['heir:access']),president=headers('president-fixture',['president:access']);
  expect((await a.inject({url:'/api/v1/president/dashboard',headers:heir})).statusCode).toBe(403);
  expect((await a.inject({url:'/api/v1/heir/dashboard',headers:president})).statusCode).toBe(403);
  expect((await a.inject({url:'/api/v1/admin/users',headers:president})).statusCode).toBe(403);
  expect((await a.inject({url:'/api/v1/heir/dashboard',headers:heir})).statusCode).toBe(200);
  expect((await a.inject({url:'/api/v1/president/dashboard',headers:president})).statusCode).toBe(200);
  const update={method:'PUT' as const,url:'/api/v1/admin/users/user-01/status',headers:admin};
  expect((await a.inject({...update,payload:{status:'UNKNOWN'}})).statusCode).toBe(400);
  expect((await a.inject({...update,payload:{status:'SUSPENDED'}})).statusCode).toBe(200);
  expect((await b.inject({url:'/api/v1/admin/users',headers:admin})).json().data[0].status).toBe('ACTIVE');
  expect((await a.inject({url:'/api/v1/admin/users',headers:admin})).json().data[0].status).toBe('SUSPENDED');
  expect((await a.inject({method:'PUT',url:'/api/v1/admin/channels/missing/moderate',headers:admin,payload:{status:'APPROVED'}})).statusCode).toBe(404);
  expect((await a.inject({method:'PUT',url:'/api/v1/admin/ai-config',headers:admin,payload:{model:'',temperature:5,maxTokens:-1,dailyVideoLimit:-1}})).statusCode).toBe(400);
 },30000);
});
