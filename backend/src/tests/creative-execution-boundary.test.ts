import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, NoopLogger } from '../app/server.js';
import { loadEnvironment } from '../config/environment.js';
import { JwtService } from '../auth/jwt.service.js';
import { AssistantService } from '../ai-assistant/assistant-service.js';

const secret='synthetic-creative-execution-fixture-only-secret';
const permissions=['ai:chat','music:read','music:license','genre:read','quality:read'];
const apps: Awaited<ReturnType<typeof buildApp>>[]=[];
async function makeApp(mode:'test'|'production'='test'){
 const a=await buildApp({config:loadEnvironment({NODE_ENV:mode,DATABASE_URL:'postgresql://localhost:5432/youtube_os',JWT_SECRET:secret,AUTH_BOOTSTRAP_ADMIN_PASSWORD:'synthetic-admin-password'}),logger:new NoopLogger()});apps.push(a);return a;
}
const headers=(id:string)=>({authorization:'Bearer '+new JwtService(secret,'7d','30d').sign({id,email:id+'@example.test',role:'Creator',permissions})});
afterEach(async()=>Promise.all(apps.splice(0).map(a=>a.close())));

describe('Creative media execution boundaries',()=>{
 it('does not issue mock AI output, music licenses, genre signals or quality PASS outside explicit test mode',async()=>{
  const a=await makeApp('production'),h=headers('creative-owner');
  const actions=[
    {method:'POST' as const,url:'/api/v1/ai/chat/send',payload:{prompt:'synthetic'}},
    {method:'GET' as const,url:'/api/v1/ai/chat/history'},
    {method:'GET' as const,url:'/api/v1/music'},
    {method:'POST' as const,url:'/api/v1/music/track-sunrise/license',payload:{commercialUse:true}},
    {method:'GET' as const,url:'/api/v1/genres/recommendations?channelId=synthetic'},
    {method:'GET' as const,url:'/api/v1/quality/readiness/video-aurora'},
  ];
  for(const action of actions){
    expect((await a.inject(action)).statusCode).toBe(401);
    const response=await a.inject({...action,headers:h});expect(response.statusCode).toBe(503);expect(response.json().data).toBeUndefined();
  }
 });
 it('makes fixture licensing explicit and rejects inherited property IDs',async()=>{
  const a=await makeApp(),h=headers('creative-owner');
  const license=await a.inject({method:'POST',url:'/api/v1/music/track-sunrise/license',headers:h,payload:{commercialUse:true}});
  expect(license.json().data).toMatchObject({mockOnly:true,realLicenseGranted:false});
  expect((await a.inject({url:'/api/v1/quality/score/constructor',headers:h})).statusCode).toBe(404);
  expect((await a.inject({url:'/api/v1/quality/score/video-aurora',headers:h})).statusCode).toBe(200);
 });
 it('genre fixture cache is scoped by authenticated owner and exact channel',async()=>{
  const a=await makeApp(),first=headers('creative-a'),second=headers('creative-b'),url='/api/v1/genres/recommendations?channelId=SyntheticChannel';
  expect((await a.inject({url,headers:first})).json().data.cacheHit).toBe(false);
  expect((await a.inject({url,headers:first})).json().data.cacheHit).toBe(true);
  expect((await a.inject({url,headers:second})).json().data.cacheHit).toBe(false);
  expect((await a.inject({url:url.replace("SyntheticChannel","syntheticchannel"),headers:first})).json().data.cacheHit).toBe(false);
 });
 it('failed mock assistant replies do not leave orphan prompts, and returned sessions do not mutate storage',async()=>{
  const service=new AssistantService({fixedDelayMs:0});
  await expect(service.sendMessage('synthetic-a','please fail')).rejects.toThrow();
  expect(service.listSessions('synthetic-a')).toHaveLength(0);
  const r=await service.sendMessage('synthetic-a','help with planning');
  r.session.messages.length=0;
  expect(service.getSession('synthetic-a',r.session.id).messages).toHaveLength(2);
  await expect(service.sendMessage('synthetic-b','try foreign',r.session.id)).rejects.toThrow(/not found/i);
  await expect(service.sendMessage('synthetic-a','timeout please',r.session.id)).rejects.toThrow();
  expect(service.getSession('synthetic-a',r.session.id).messages).toHaveLength(2);
 });
});
