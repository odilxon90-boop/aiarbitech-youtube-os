import test from 'node:test';
import assert from 'node:assert/strict';
import { GlobalApiClient } from '../src/services/global-api/client.ts';
import { GlobalWalletApi } from '../src/services/global-api/wallet.ts';
import { GlobalPaymentApi } from '../src/services/global-api/payment.ts';
import { GlobalNotificationApi } from '../src/services/global-api/notification.ts';
import { GlobalAuthApi } from '../src/services/global-api/auth.ts';
import { GlobalAuditApi } from '../src/services/global-api/audit.ts';
const fixtureOptions={baseURL:'https://api.test',apiKey:'synthetic-fixture-key',fixtureOnly:true};
test('unverified Core legacy wrappers cannot be enabled by a real URL or credential',()=>{
 const fetchImpl=()=>{throw Error('Unexpected network');};
 for(const options of [{baseURL:'https://api.test',apiKey:'synthetic-fixture-key',fetchImpl},{...fixtureOptions,fetchImpl:globalThis.fetch},{...fixtureOptions,baseURL:'https://api.example.invalid',fetchImpl},{...fixtureOptions,apiKey:'some-real-key',fetchImpl}])assert.throws(()=>new GlobalApiClient(options),/disabled|reserved synthetic/);
});
test('fixture-only handlers map wallet, payment, auth, notification and audit through reserved URL, never external',async()=>{
 const calls=[];
 const c=new GlobalApiClient({...fixtureOptions,fetchImpl:async(url,init)=>{calls.push({url,init});return new Response(JSON.stringify({id:'fixture'}),{status:200});}});
 await new GlobalWalletApi(c).debit('id',5);
 await new GlobalPaymentApi(c).refundPayment('id');
 await new GlobalAuthApi(c).login('fixture@example.test','synthetic-password');
 await new GlobalNotificationApi(c).sendEmail('fixture@example.test','fixture','fixture');
 await new GlobalAuditApi(c).getLogs('id','video');
 assert.equal(calls.length,5);assert.ok(calls.every(x=>String(x.url).startsWith('https://api.test/')&&x.init.redirect==='error'&&x.init.headers['X-API-Key']==='synthetic-fixture-key'));
 assert.equal(calls[0].url,'https://api.test/wallets/id/debit');
 assert.equal(calls[1].url,'https://api.test/payments/id/refund');
});
test('retry is permitted only for GET; no repeated synthetic mutation following uncertainty',async()=>{
 let calls=0;
 const c=new GlobalApiClient({...fixtureOptions,retries:2,fetchImpl:async()=>{calls++;return new Response('',{status:503});}});
 await assert.rejects(()=>new GlobalWalletApi(c).debit('id',5),{status:503,retryable:false});assert.equal(calls,1);
 await assert.rejects(()=>new GlobalPaymentApi(c).refundPayment('id'),{status:503,retryable:false});assert.equal(calls,2);
 await assert.rejects(()=>c.get('/health'),{status:503});assert.equal(calls,5);
});
test('blocks path escape and unbounded options without executing fetch',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;return new Response('{}');};
 const c=new GlobalApiClient({...fixtureOptions,fetchImpl});
 for(const path of ['//other.invalid/x','/a/../b','/a\\b','/foo#bar'])await assert.rejects(()=>c.get(path),{status:400});
 assert.throws(()=>new GlobalApiClient({...fixtureOptions,fetchImpl,retries:999}),{status:400});
 assert.equal(calls,0);
});
