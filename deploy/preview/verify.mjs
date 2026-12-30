import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { preview } from './serve.mjs';

const root = process.argv[2];
assert.ok(root, 'Pass the generated dist directory');
const server = preview(root).listen(0, '127.0.0.1');
await once(server, 'listening');
const url = 'http://127.0.0.1:' + server.address().port;
try {
  for (const path of ['/', '/login', '/register', '/forgot-password', '/youtube-os/creator']) {
    const response = await fetch(url + path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-security-policy'), /connect-src 'none'/);
    const html = await response.text();
    const assets = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), m => m[1]);
    assert.ok(assets.some(asset => asset.endsWith('.js')));
    for (const asset of assets) assert.equal((await fetch(url + asset)).status, 200);
  }
  for (const path of ['/admin','/youtube-os/admin','/president','/heir','/api/v1/auth/me','/.env']) {
    assert.equal((await fetch(url + path)).status, 404);
  }
  assert.equal((await fetch(url + '/api/v1/auth/login', {method:'POST'})).status, 405);
  console.log('PASS offline preview, assets and route restrictions');
} finally { server.close(); }
