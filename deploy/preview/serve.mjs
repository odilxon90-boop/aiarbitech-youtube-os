// Offline Creator AI staging only. The proxy should terminate TLS on a dedicated staging origin.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function preview(root) {
  return createServer(async (request, response) => {
    response.setHeader('Content-Security-Policy', [
      "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:", "font-src 'self'", "connect-src 'none'",
      "form-action 'none'", "frame-ancestors 'none'", "base-uri 'none'",
    ].join('; '));
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Robots-Tag', 'noindex, nofollow');
    response.setHeader('Referrer-Policy', 'no-referrer');
    if (!['GET','HEAD'].includes(request.method)) return response.writeHead(405).end();
    const path = request.url.split('?')[0];
    const asset = /^\/assets\/[\w.-]+\.(css|js)$/.exec(path);
    const page = /^\/(?:youtube-os\/)?(?:welcome|web-services|login|signup|register|forgot-password|creator|goals|assistant|analytics|workflow|prompts|music|settings|wallet|governance)?\/?$/.test(path);
    if (!asset && !page) return response.writeHead(404).end();
    try {
      const body = await readFile(join(root, asset ? path.slice(1) : 'index.html'));
      const type = !asset ? 'text/html' : asset[1] === 'js' ? 'text/javascript' : 'text/css';
      response.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Pass the staging dist directory');
  preview(process.argv[2]).listen(Number(process.env.PORT || 4173), '127.0.0.1');
}
