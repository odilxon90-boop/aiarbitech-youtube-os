import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, NoopLogger } from '../app/server.js';
import { loadEnvironment } from '../config/environment.js';
import { JwtService } from '../auth/jwt.service.js';
const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
const permissions=['onboarding:access','twin:access','success:access','intelligence:read'];
const jwtSecret='synthetic-personalization-boundary-key-never-deploy';
const config=(mode:'test'|'production')=>loadEnvironment({NODE_ENV:mode,DATABASE_URL:'postgresql://localhost:5432/youtube_os',JWT_SECRET:jwtSecret,AUTH_BOOTSTRAP_ADMIN_PASSWORD:'synthetic-test-admin-password'});
function headers(id:string){return {authorization:'Bearer '+new JwtService(jwtSecret,'7d','30d').sign({id,email:id+'@example.test',role:'Creator',permissions})};}
async function app(mode:'test'|'production'='test'){const a=await buildApp({config:config(mode),logger:new NoopLogger()});apps.push(a);return a}
afterEach(async()=>Promise.all(apps.splice(0).map(a=>a.close())));
describe('Creator personalization ownership and availability',()=>{
 it('onboarding derives owner from authentication, rejects forged owner and keeps app instances isolated',async()=>{
  const a=await app(),b=await app();
  const first=headers('synthetic-owner-a'),second=headers('synthetic-owner-b');
  const own=await a.inject({method:'POST',url:'/api/v1/onboarding/step/profile',headers:first,payload:{data:{name:'Synthetic fixture'}}});
  expect(own.statusCode).toBe(200);expect(own.json().data).toMatchObject({userId:'synthetic-owner-a',progress:11});
  expect((await a.inject({method:'POST',url:'/api/v1/onboarding/step/goal',headers:second,payload:{userId:'synthetic-owner-a',data:{}}})).statusCode).toBe(403);
  expect((await a.inject({url:'/api/v1/onboarding/status?userId=synthetic-owner-a',headers:second})).statusCode).toBe(403);
  expect((await a.inject({url:'/api/v1/onboarding/status',headers:second})).json().data.progress).toBe(0);
  expect((await b.inject({url:'/api/v1/onboarding/status',headers:first})).json().data.progress).toBe(0);
  expect((await a.inject({method:'POST',url:'/api/v1/onboarding/step/profile',headers:first,payload:{data:null}})).statusCode).toBe(400);
  expect((await a.inject({method:'POST',url:'/api/v1/onboarding/step/not-real',headers:first,payload:{data:{}}})).statusCode).toBe(404);
 });
 it('twin mock state and learning remain owner-scoped with no autonomous execution',async()=>{
  const a=await app(),b=await app(),one=headers('twin-owner-a'),two=headers('twin-owner-b');
  const activated=await a.inject({method:'POST',url:'/api/v1/twin/activate',headers:one});
  expect(activated.json().data).toMatchObject({status:'ACTIVE',autonomyEnabled:false,mode:'MOCK_ONLY',networkRequestPerformed:false});
  expect((await a.inject({url:'/api/v1/twin/status',headers:two})).json().data.status).toBe('LEARNING');
  const learn=await a.inject({method:'POST',url:'/api/v1/twin/learn',headers:one,payload:{source:'Synthetic feedback',summary:'Short intro'}});
  expect(learn.statusCode).toBe(200);
  expect((await a.inject({url:'/api/v1/twin/status',headers:one})).json().data.learningCount).toBe(1);
  expect((await a.inject({url:'/api/v1/twin/status',headers:two})).json().data.learningCount).toBe(0);
  expect((await b.inject({url:'/api/v1/twin/status',headers:one})).json().data.learningCount).toBe(0);
  expect((await a.inject({method:'POST',url:'/api/v1/twin/learn',headers:one,payload:{source:42,summary:''}})).statusCode).toBe(400);
 });
 it('production blocks four unconnected modules after authorization',async()=>{
  const a=await app('production'),h=headers('synthetic-owner');
  for(const url of ['/api/v1/onboarding/steps','/api/v1/onboarding/status','/api/v1/twin/status','/api/v1/twin/decisions','/api/v1/success-score/current','/api/v1/intelligence/profile']){
   expect((await a.inject({url})).statusCode).toBe(401);
   const r=await a.inject({url,headers:h});expect(r.statusCode).toBe(503);expect(r.json().data).toBeUndefined();
  }
  const activation=await a.inject({method:'POST',url:'/api/v1/twin/activate',headers:h});expect(activation.statusCode).toBe(503);
 });
});
