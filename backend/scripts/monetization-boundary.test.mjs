import test from 'node:test';
import assert from 'node:assert/strict';
import { registerMonetizationRoutes } from '../src/monetization/monetization-routes.ts';
import { MonetizationService, RevenueAutoDistributor } from '../src/monetization/monetization-service.ts';

const wallet = '0x' + '1'.repeat(40);
const status = 'GET /api/v1/monetization/status';
const history = 'GET /api/v1/monetization/withdrawals';
const submit = 'POST /api/v1/monetization/withdrawals';
const register = (enabled) => {
  const routes = new Map();
  registerMonetizationRoutes({get:(p,h)=>routes.set('GET '+p,h), post:(p,h)=>routes.set('POST '+p,h)}, enabled);
  return (key, req) => routes.get(key)(req);
};
const request = (sub = 'synthetic-owner', body = {amountUsdCents:100_000,destinationAddress:wallet}) =>
  ({ correlationId:'fixture-monetization', auth:{sub}, body });

test('actual monetization handlers authenticate then deny every non-test financial surface', async () => {
  const app = register(false);
  for (const route of [status, history, submit]) {
    await assert.rejects(() => app(route, {...request(), auth:undefined}), {statusCode:401});
    await assert.rejects(() => app(route, request()), {statusCode:503, code:'MCN_SETTLEMENT_NOT_VERIFIED'});
  }
  const service = new MonetizationService();
  await assert.rejects(()=> service.status('synthetic-owner'), {statusCode:503});
  await assert.rejects(()=> service.request({...request().body,userId:'synthetic-owner',twoFactorConfirmed:false}), {statusCode:503});
  assert.throws(()=>service.history('synthetic-owner'),{statusCode:503});
  assert.throws(()=>service.audits('synthetic-owner'),{statusCode:503});
  assert.throws(()=>new RevenueAutoDistributor().distribute(101), {code:'MCN_SETTLEMENT_NOT_VERIFIED'});
});

test('actual test route owner/app isolation, labelled evidence and defensive history copy', async () => {
  const first = register(true), second = register(true);
  const response = (await first(submit, request())).data;
  assert.equal(response.status,'SANDBOX_EXECUTED');
  assert.equal(response.mockOnly,true);
  assert.equal(response.realMoneyMovement,false);
  const result = (await first(history,request())).data;
  assert.equal(result.withdrawals.length,1);
  assert.equal(result.auditEvents.length,2);
  assert.equal(result.realMoneyMovement,false);
  result.withdrawals[0].amountUsdCents = 0;
  assert.equal((await first(history,request())).data.withdrawals[0].amountUsdCents,100_000);
  assert.equal((await first(history,request('synthetic-other'))).data.withdrawals.length,0);
  assert.equal((await second(history,request())).data.withdrawals.length,0);
  assert.equal((await first(status,request())).data.testBalanceUsdCents,1_150_000);
  assert.equal((await second(status,request())).data.testBalanceUsdCents,1_250_000);
});

test('concurrent fixture requests cannot bypass the same daily limit', async () => {
  const app = register(true);
  const outcomes = await Promise.all([app(submit,request()),app(submit,request())]);
  assert.deepEqual(outcomes.map(x=>x.data.status).sort(),['BLOCKED','SANDBOX_EXECUTED']);
  assert.equal((await app(status,request())).data.testBalanceUsdCents,1_150_000);
});

test('malformed amounts and destination shape fail before fixture mutation, source owner not spoofable', async () => {
  const app = register(true);
  for (const body of [null,{}, {amountUsdCents:'1',destinationAddress:wallet}, {amountUsdCents:1,destinationAddress:1},
    {amountUsdCents:1,destinationAddress:wallet,twoFactorConfirmed:'true'}, {amountUsdCents:1.5,destinationAddress:wallet}]) {
    await assert.rejects(()=>app(submit,request('synthetic-owner',body)),{statusCode:400});
  }
  const result = (await app(submit,request('synthetic-owner',{...request().body,userId:'victim'}))).data;
  assert.equal(result.userId,'synthetic-owner');
  assert.equal((await app(history,request('victim'))).data.withdrawals.length,0);
});

test('fixture store is bounded without dropping limit history', async () => {
  const service = new MonetizationService(true);
  const input = { userId:'synthetic-owner', amountUsdCents:1, destinationAddress:'invalid', twoFactorConfirmed:false };
  for(let i=0;i<500;i++) await service.request(input);
  await assert.rejects(()=>service.request(input), {code:'FIXTURE_STORE_FULL', statusCode:429});
  assert.equal(service.history(input.userId).length,500);
});
